use std::collections::{HashMap, HashSet};
use crate::parser::types::{AgentEvent, AgentState, AgentStatus, DashboardStats, LogEntry, LogLevel, StationId};

/// Central registry of all agent states, updated by incoming events.
pub struct AgentRegistry {
    pub agents: HashMap<String, AgentState>,
    pub stats: DashboardStats,
    pub log_buffer: Vec<LogEntry>,
    pub achievements_unlocked: HashSet<String>,
    /// Track the last status per agent to detect delegate → work → idle workflow patterns
    last_status: HashMap<String, AgentStatus>,
    /// Per-agent workflow step tracker: counts consecutive delegate+active steps
    workflow_pending: HashMap<String, WorkflowStep>,
    /// Unique external integrations seen during this session.
    active_integrations: HashSet<String>,
    /// Unique MCP servers seen during this session.
    active_mcp_servers: HashSet<String>,
    /// Unique skills seen during this session.
    active_skills: HashSet<String>,
}

/// Tracks the in-progress step of a delegate→work→idle workflow per agent
#[derive(Debug, Clone, PartialEq, Eq)]
enum WorkflowStep {
    Delegated,
    Working,
}

impl AgentRegistry {
    pub fn new() -> Self {
        Self {
            agents: HashMap::new(),
            stats: DashboardStats::default(),
            log_buffer: Vec::new(),
            achievements_unlocked: HashSet::new(),
            last_status: HashMap::new(),
            workflow_pending: HashMap::new(),
            active_integrations: HashSet::new(),
            active_mcp_servers: HashSet::new(),
            active_skills: HashSet::new(),
        }
    }

    /// Apply an incoming event, updating the relevant agent's state.
    pub fn apply_event(&mut self, event: &AgentEvent) {
        let agent_id = event.agent_id.clone();

        // --- Upsert agent ---
        let agent = self
            .agents
            .entry(agent_id.clone())
            .or_insert_with(|| AgentState {
                agent_id: agent_id.clone(),
                model: event.model.clone(),
                status: AgentStatus::Idle,
                station: StationId::Command,
                boost: None,
                bubble: String::new(),
                tokens_total: 0,
                xp: 0,
                level: 1,
                current_task: None,
            });

        // Update fields from event
        agent.model = event.model.clone();
        agent.status = event.status.clone();
        agent.boost = event.boost.clone();
        agent.bubble = event.message.clone().unwrap_or_default();
        agent.current_task = event.tool_call.clone();

        // If Idle, reset station to Command; otherwise use event station
        if event.status == AgentStatus::Idle {
            agent.station = StationId::Command;
        } else {
            agent.station = event.station.clone();
        }

        // --- Tokens ---
        agent.tokens_total += event.tokens_used;

        // --- XP ---
        let mut xp_gain: u64 = 10; // base per event
        if event.tool_call.is_some() {
            xp_gain += 50; // bonus for tool use
        }
        if !event.files_changed.is_empty() {
            xp_gain += 100; // bonus for file changes
        }
        agent.xp += xp_gain;
        agent.level = (agent.xp / 800) as u32 + 1;

        // --- Stats: total_tokens ---
        self.stats.total_tokens += event.tokens_used;

        // --- Stats: lines changed ---
        let lines: u32 = event.files_changed.iter().map(|f| f.lines_added).sum();
        if lines > 0 {
            self.stats.total_lines_changed += lines;
        }

        // --- Stats: commits (git push detection) ---
        if let Some(ref cmd) = event.bash_command {
            if cmd.contains("git push") {
                self.stats.total_commits += 1;
            }
        }

        // --- Stats: unique agents_used ---
        if !self.stats.agents_used.contains(&agent_id) {
            self.stats.agents_used.push(agent_id.clone());
        }

        // --- Stats: unique boosts_used ---
        if let Some(ref boost) = event.boost {
            let boost_name = format!("{:?}", boost);
            if !self.stats.boosts_used.contains(&boost_name) {
                self.stats.boosts_used.push(boost_name);
            }
        }

        // --- Track active integrations, MCP servers, and skills ---
        if let Some(ref name) = event.integration {
            if !name.is_empty() {
                self.active_integrations.insert(name.clone());
            }
        }
        if let Some(ref name) = event.mcp_server {
            if !name.is_empty() {
                self.active_mcp_servers.insert(name.clone());
            }
        }
        if let Some(ref name) = event.skill_active {
            if !name.is_empty() {
                self.active_skills.insert(name.clone());
            }
        }

        // --- Workflow detection: delegate → work → idle ---
        let prev_step = self.workflow_pending.get(&agent_id).cloned();
        match event.status {
            AgentStatus::Delegating => {
                self.workflow_pending.insert(agent_id.clone(), WorkflowStep::Delegated);
            }
            AgentStatus::Thinking
            | AgentStatus::Coding
            | AgentStatus::Bash
            | AgentStatus::Reviewing => {
                if prev_step == Some(WorkflowStep::Delegated) {
                    self.workflow_pending.insert(agent_id.clone(), WorkflowStep::Working);
                }
            }
            AgentStatus::Idle => {
                if prev_step == Some(WorkflowStep::Working) {
                    self.stats.workflow_count += 1;
                }
                self.workflow_pending.remove(&agent_id);
            }
        }

        // Keep last status for reference
        self.last_status.insert(agent_id.clone(), event.status.clone());

        // --- Log entry ---
        let msg = event
            .message
            .clone()
            .unwrap_or_else(|| format!("{:?}", event.status));
        let log_entry = LogEntry {
            timestamp: event.timestamp,
            agent_id: agent_id.clone(),
            message: msg,
            level: LogLevel::Info,
        };
        self.log_buffer.push(log_entry);
        if self.log_buffer.len() > 100 {
            let excess = self.log_buffer.len() - 100;
            self.log_buffer.drain(0..excess);
        }
    }

    /// Check achievement thresholds and return newly unlocked IDs.
    pub fn check_achievements(&mut self) -> Vec<String> {
        let mut newly_unlocked = Vec::new();

        // Workflow achievements
        let workflow_thresholds = [
            (1u32, "workflow_1"),
            (5u32, "workflow_5"),
            (10u32, "workflow_10"),
        ];
        for (threshold, id) in &workflow_thresholds {
            if self.stats.workflow_count >= *threshold && !self.achievements_unlocked.contains(*id) {
                self.achievements_unlocked.insert(id.to_string());
                newly_unlocked.push(id.to_string());
            }
        }

        // Token achievements
        let token_thresholds = [
            (10_000u64, "tokens_10k"),
            (100_000u64, "tokens_100k"),
        ];
        for (threshold, id) in &token_thresholds {
            if self.stats.total_tokens >= *threshold && !self.achievements_unlocked.contains(*id) {
                self.achievements_unlocked.insert(id.to_string());
                newly_unlocked.push(id.to_string());
            }
        }

        // Commit achievements
        let commit_thresholds = [
            (5u32, "commits_5"),
            (20u32, "commits_20"),
        ];
        for (threshold, id) in &commit_thresholds {
            if self.stats.total_commits >= *threshold && !self.achievements_unlocked.contains(*id) {
                self.achievements_unlocked.insert(id.to_string());
                newly_unlocked.push(id.to_string());
            }
        }

        // Agents used achievement (12 unique agents)
        if self.stats.agents_used.len() >= 12 && !self.achievements_unlocked.contains("agents_12") {
            self.achievements_unlocked.insert("agents_12".to_string());
            newly_unlocked.push("agents_12".to_string());
        }

        // Boosts used achievement (5 unique boosts)
        if self.stats.boosts_used.len() >= 5 && !self.achievements_unlocked.contains("boosts_5") {
            self.achievements_unlocked.insert("boosts_5".to_string());
            newly_unlocked.push("boosts_5".to_string());
        }

        newly_unlocked
    }

    /// All current agent states as a Vec for IPC serialization.
    pub fn get_states(&self) -> Vec<AgentState> {
        self.agents.values().cloned().collect()
    }

    /// Last N log entries.
    pub fn get_logs(&self, count: usize) -> Vec<LogEntry> {
        let start = self.log_buffer.len().saturating_sub(count);
        self.log_buffer[start..].to_vec()
    }

    /// Current aggregate dashboard statistics.
    pub fn get_stats(&self) -> DashboardStats {
        self.stats.clone()
    }

    pub fn get_active_integrations(&self) -> Vec<String> {
        self.active_integrations.iter().cloned().collect()
    }

    pub fn get_active_mcp_servers(&self) -> Vec<String> {
        self.active_mcp_servers.iter().cloned().collect()
    }

    pub fn get_active_skills(&self) -> Vec<String> {
        self.active_skills.iter().cloned().collect()
    }
}
