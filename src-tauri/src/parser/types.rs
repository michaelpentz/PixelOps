use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::fmt;

/// The AI provider behind an agent.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
pub enum Provider {
    /// Anthropic's Claude family of models.
    Claude,
    /// OpenAI's Codex / GPT family of models.
    Codex,
    /// Google DeepMind's Gemini family of models.
    Gemini,
}

impl fmt::Display for Provider {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Provider::Claude => write!(f, "Claude"),
            Provider::Codex => write!(f, "Codex"),
            Provider::Gemini => write!(f, "Gemini"),
        }
    }
}

/// Specific model variant offered by a provider.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
pub enum AgentModel {
    // ── Claude models ────────────────────────────────────────────────────────
    #[serde(rename = "opus-4-6")]
    Opus46,
    #[serde(rename = "sonnet-4-6")]
    Sonnet46,
    #[serde(rename = "haiku-4-5")]
    Haiku45,
    #[serde(rename = "sonnet-4-5")]
    Sonnet45,
    #[serde(rename = "opus-4-5")]
    Opus45,

    // ── Codex / GPT models ───────────────────────────────────────────────────
    #[serde(rename = "gpt-5.4")]
    Gpt54,
    #[serde(rename = "gpt-5.4-fast")]
    Gpt54Fast,
    #[serde(rename = "gpt-5.3-codex")]
    Gpt53Codex,
    #[serde(rename = "gpt-5.2-codex")]
    Gpt52Codex,
    #[serde(rename = "gpt-5.1-codex-max")]
    Gpt51CodexMax,
    #[serde(rename = "gpt-5.1-codex-mini")]
    Gpt51CodexMini,
    #[serde(rename = "gpt-5-mini")]
    Gpt5Mini,

    // ── Gemini models ────────────────────────────────────────────────────────
    #[serde(rename = "gemini-3.1-pro")]
    Gemini31Pro,
    #[serde(rename = "gemini-3.1-flash-lite")]
    Gemini31FlashLite,
    #[serde(rename = "gemini-3.0-pro")]
    Gemini30Pro,
    #[serde(rename = "gemini-3.0-flash")]
    Gemini30Flash,
    #[serde(rename = "gemini-2.5-flash")]
    Gemini25Flash,
}

impl fmt::Display for AgentModel {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            AgentModel::Opus46 => write!(f, "claude-opus-4-6"),
            AgentModel::Sonnet46 => write!(f, "claude-sonnet-4-6"),
            AgentModel::Haiku45 => write!(f, "claude-haiku-4-5"),
            AgentModel::Sonnet45 => write!(f, "claude-sonnet-4-5"),
            AgentModel::Opus45 => write!(f, "claude-opus-4-5"),
            AgentModel::Gpt54 => write!(f, "gpt-5.4"),
            AgentModel::Gpt54Fast => write!(f, "gpt-5.4-fast"),
            AgentModel::Gpt53Codex => write!(f, "gpt-5.3-codex"),
            AgentModel::Gpt52Codex => write!(f, "gpt-5.2-codex"),
            AgentModel::Gpt51CodexMax => write!(f, "gpt-5.1-codex-max"),
            AgentModel::Gpt51CodexMini => write!(f, "gpt-5.1-codex-mini"),
            AgentModel::Gpt5Mini => write!(f, "gpt-5-mini"),
            AgentModel::Gemini31Pro => write!(f, "gemini-3.1-pro"),
            AgentModel::Gemini31FlashLite => write!(f, "gemini-3.1-flash-lite"),
            AgentModel::Gemini30Pro => write!(f, "gemini-3.0-pro"),
            AgentModel::Gemini30Flash => write!(f, "gemini-3.0-flash"),
            AgentModel::Gemini25Flash => write!(f, "gemini-2.5-flash"),
        }
    }
}

/// Reasoning / effort boost mode applied to a model call.
///
/// Each variant increases the depth of reasoning (at the cost of latency and
/// tokens).  Variants are grouped by provider; mixing a Claude boost with a
/// Codex model is a logic error that the parser should reject.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
pub enum BoostMode {
    #[serde(rename = "extended-thinking")]
    ExtendedThinking,
    #[serde(rename = "effort-low")]
    EffortLow,
    #[serde(rename = "effort-medium")]
    EffortMedium,
    #[serde(rename = "effort-high")]
    EffortHigh,
    #[serde(rename = "context-1m")]
    Context1M,
    #[serde(rename = "opus-plan")]
    OpusPlan,
    #[serde(rename = "reasoning-none")]
    ReasoningNone,
    #[serde(rename = "reasoning-low")]
    ReasoningLow,
    #[serde(rename = "reasoning-medium")]
    ReasoningMedium,
    #[serde(rename = "reasoning-high")]
    ReasoningHigh,
    #[serde(rename = "reasoning-xhigh")]
    ReasoningXHigh,
    #[serde(rename = "thinking-minimal")]
    ThinkingMinimal,
    #[serde(rename = "thinking-low")]
    ThinkingLow,
    #[serde(rename = "thinking-medium")]
    ThinkingMedium,
    #[serde(rename = "thinking-high")]
    ThinkingHigh,
    #[serde(rename = "deep-think")]
    DeepThink,
}

impl fmt::Display for BoostMode {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            BoostMode::ExtendedThinking => write!(f, "extended-thinking"),
            BoostMode::EffortLow => write!(f, "effort-low"),
            BoostMode::EffortMedium => write!(f, "effort-medium"),
            BoostMode::EffortHigh => write!(f, "effort-high"),
            BoostMode::Context1M => write!(f, "context-1m"),
            BoostMode::OpusPlan => write!(f, "opus-plan"),
            BoostMode::ReasoningNone => write!(f, "reasoning-none"),
            BoostMode::ReasoningLow => write!(f, "reasoning-low"),
            BoostMode::ReasoningMedium => write!(f, "reasoning-medium"),
            BoostMode::ReasoningHigh => write!(f, "reasoning-high"),
            BoostMode::ReasoningXHigh => write!(f, "reasoning-xhigh"),
            BoostMode::ThinkingMinimal => write!(f, "thinking-minimal"),
            BoostMode::ThinkingLow => write!(f, "thinking-low"),
            BoostMode::ThinkingMedium => write!(f, "thinking-medium"),
            BoostMode::ThinkingHigh => write!(f, "thinking-high"),
            BoostMode::DeepThink => write!(f, "deep-think"),
        }
    }
}

/// Current activity state of an agent as it appears on the workshop map.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "camelCase")]
pub enum AgentStatus {
    /// Agent is waiting for work; no active task.
    Idle,
    /// Agent is reasoning or planning — generating a response but not yet
    /// executing any tool.
    Thinking,
    /// Agent is actively writing or modifying source code.
    Coding,
    /// Agent is handing off a sub-task to another agent or workflow.
    Delegating,
    /// Agent is executing a shell command via the Bash tool.
    Bash,
    /// Agent is reviewing code, a diff, or a pull-request.
    Reviewing,
}

impl fmt::Display for AgentStatus {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            AgentStatus::Idle => write!(f, "Idle"),
            AgentStatus::Thinking => write!(f, "Thinking"),
            AgentStatus::Coding => write!(f, "Coding"),
            AgentStatus::Delegating => write!(f, "Delegating"),
            AgentStatus::Bash => write!(f, "Bash"),
            AgentStatus::Reviewing => write!(f, "Reviewing"),
        }
    }
}

/// Physical workstation in the workshop map where an agent can be located.
/// Names must match the `"station"` strings in `default-layout.json` seats.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
pub enum StationId {
    /// Central command desk — default starting position for all agents.
    #[serde(rename = "command")]
    Command,
    /// Code bench — where agents write and edit source files.
    #[serde(rename = "code-bench")]
    CodeBench,
    /// Test lab — where agents run test suites and analyse results.
    #[serde(rename = "test-lab")]
    TestLab,
    /// Research station — where agents browse the web or read documentation.
    #[serde(rename = "research")]
    ResearchStation,
    /// Terminal — where agents execute shell commands and scripts.
    #[serde(rename = "terminal")]
    Terminal,
    /// Deploy dock — where agents build, package, and release artefacts.
    #[serde(rename = "deploy-dock")]
    DeployDock,
}

impl fmt::Display for StationId {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            StationId::Command => write!(f, "Command"),
            StationId::CodeBench => write!(f, "Code Bench"),
            StationId::TestLab => write!(f, "Test Lab"),
            StationId::ResearchStation => write!(f, "Research Station"),
            StationId::Terminal => write!(f, "Terminal"),
            StationId::DeployDock => write!(f, "Deploy Dock"),
        }
    }
}

/// A single file changed during a coding session.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FileChange {
    /// Repository-relative or absolute path of the modified file.
    pub path: String,
    /// Number of lines added (net; deletions are not separately tracked here).
    pub lines_added: u32,
    /// Programming language inferred from the file extension (e.g. `"rust"`).
    pub language: String,
}

/// A parsed event from a single JSONL line in a session log.
///
/// Each `AgentEvent` represents one snapshot of an agent's activity at a
/// specific point in time.  Fields that are not relevant to the current
/// activity are `None` / empty.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentEvent {
    /// UTC timestamp of the event as recorded in the log.
    pub timestamp: DateTime<Utc>,
    /// Unique identifier of the agent that emitted this event.
    pub agent_id: String,
    /// Model the agent was running at the time of the event.
    pub model: AgentModel,
    /// Activity the agent was performing at the time of the event.
    pub status: AgentStatus,
    /// Workstation the agent was occupying at the time of the event.
    pub station: StationId,
    /// Optional boost / reasoning mode active during this event.
    pub boost: Option<BoostMode>,
    /// Text shown in the agent's speech bubble on the map.
    pub message: Option<String>,
    /// Name of the tool being invoked, if any (e.g. `"Read"`, `"Bash"`).
    pub tool_call: Option<String>,
    /// List of files modified during this event.
    pub files_changed: Vec<FileChange>,
    /// Shell command being executed, populated when `status` is `Bash`.
    pub bash_command: Option<String>,
    /// Active external integration (e.g. `"github"`, `"jira"`, `"slack"`).
    pub integration: Option<String>,
    /// Active MCP server (e.g. `"filesystem"`, `"browser"`).
    pub mcp_server: Option<String>,
    /// Cumulative tokens consumed up to and including this event.
    pub tokens_used: u64,
    /// Name of the Claude Code skill active during this event, if any.
    pub skill_active: Option<String>,
    /// Name of the Claude Code extension active during this event, if any.
    pub extension_active: Option<String>,
}

/// Live state of a single agent as tracked by the registry.
///
/// The registry merges incoming `AgentEvent`s into one `AgentState` per
/// agent, keeping only the most recent values.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentState {
    /// Unique identifier of the agent.
    pub agent_id: String,
    /// Model the agent is currently using.
    pub model: AgentModel,
    /// Current activity status.
    pub status: AgentStatus,
    /// Workstation the agent currently occupies.
    pub station: StationId,
    /// Active boost mode, if any.
    pub boost: Option<BoostMode>,
    /// Current speech-bubble text shown on the map.
    pub bubble: String,
    /// Lifetime token count accumulated across all events.
    pub tokens_total: u64,
    /// Experience points earned (used for level-up progression).
    pub xp: u64,
    /// Current agent level derived from `xp`.
    pub level: u32,
    /// Description of the task the agent is currently working on.
    pub current_task: Option<String>,
}

impl Default for AgentState {
    /// Returns an `AgentState` representing a fresh, unnamed agent that is
    /// idle at the `Command` station with no accumulated tokens or XP.
    fn default() -> Self {
        AgentState {
            agent_id: String::new(),
            model: AgentModel::Sonnet46,
            status: AgentStatus::Idle,
            station: StationId::Command,
            boost: None,
            bubble: String::new(),
            tokens_total: 0,
            xp: 0,
            level: 1,
            current_task: None,
        }
    }
}

/// Aggregate dashboard statistics shown in the stats panel.
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct DashboardStats {
    /// Total tokens consumed across all agents in the current session.
    pub total_tokens: u64,
    /// Total number of commits made during the session.
    pub total_commits: u32,
    /// Total net lines changed across all file edits.
    pub total_lines_changed: u32,
    /// Number of distinct workflows triggered.
    pub workflow_count: u32,
    /// Identifiers of every agent that has been active at least once.
    pub agents_used: Vec<String>,
    /// Display names of every boost mode that has been activated.
    pub boosts_used: Vec<String>,
}

/// Severity level for a log entry displayed in the log drawer.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "camelCase")]
pub enum LogLevel {
    /// Informational message; normal operational output.
    Info,
    /// Warning: something unexpected occurred but execution continued.
    Warning,
    /// Error: an operation failed and may require attention.
    Error,
}

impl fmt::Display for LogLevel {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            LogLevel::Info => write!(f, "INFO"),
            LogLevel::Warning => write!(f, "WARN"),
            LogLevel::Error => write!(f, "ERROR"),
        }
    }
}

/// A single log entry for the log drawer.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LogEntry {
    /// UTC timestamp when the log line was emitted.
    pub timestamp: DateTime<Utc>,
    /// Identifier of the agent that produced this log line.
    pub agent_id: String,
    /// Human-readable log message.
    pub message: String,
    /// Severity level of the message.
    pub level: LogLevel,
}
