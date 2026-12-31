// Round 48: semantic relevance map for media glyphs.
//
// A figure glyph is a claim about the thing it sits beside. `database` next to "Persistent state"
// is a figure; `flask` next to "Persistent state" is decoration. Each kind maps to the vocabulary a
// paper would use for the concept it draws, and the audit checks that the glyph's context (its
// nearest label + the texts of the card it sits in, or the figure text for role badges) shares at
// least one keyword.
//
// Two families:
//   ICON_SEMANTICS / ILLUSTRATION_SEMANTICS — concept glyphs: checked against their local context.
//   ROLE_SEMANTICS — attribute badges (trainable gear, frozen snowflake, fast lightning, warn,
//     merge, verify ...): they annotate a module's role, so they are checked against the whole
//     figure vocabulary (legend, labels, evidence) instead of one neighbouring label.
// Kinds in neither table (step badges, plain marks) are not judged.

export const ICON_SEMANTICS = {
  database: ["database", "memory", "cache", "bank", "store", "storage", "state", "table", "index", "retrieve", "retrieval", "record", "buffer", "pool", "slot", "slots", "replay", "db", "corpus", "repository", "repos", "event", "history", "hist", "keep", "retained", "kv", "persistent", "memo", "gist", "register", "ledger", "ring", "overwrite", "sink", "sinks", "hbm", "evict", "eviction", "fifo", "queue", "bank", "persist","dataset","offline","diverse","data","batch","replay","expert",,"task","budget","constraint","constraints"],
  cpu: ["model", "network", "encoder", "decoder", "module", "compute", "transformer", "layer", "mlp", "block", "processor", "head", "net", "neural", "params", "weights", "backbone", "drafter", "predictor", "classifier", "scorer", "estimator", "unit", "system", "architecture", "expert", "adapter", "student", "teacher", "dit", "vae", "vit", "vlm", "llm", "qwen", "wam", "skill", "workbench", "service", "server", "agent", "模型", "网络"],
  brain: ["reasoning", "reason", "knowledge", "think", "agent", "policy", "planner", "cognition", "world", "insight", "intelligence", "decision", "planning", "belief", "mental", "concept", "semantic", "regression", "symbolic", "reuse", "reuses", "frozen", "qwen", "llm", "vlm", "prior", "memory", "readout", "stable", "ear", "controller"],
  robot: ["robot", "agent", "actor", "embodied", "manipulation", "arm", "actuator", "cua", "interact", "execution", "execute", "controller", "drone", "vehicle", "action", "actions", "replan", "replanning", "rollout", "policy", "execute", "robottwin", "libero", "discrete", "transferable", "embodiment"],
  flask: ["chemistry", "experiment", "scientific", "lab", "molecule", "synthesis", "simulation", "reaction", "physics", "symbolic", "science", "probe", "diagnose", "test"],
  scroll: ["document", "text", "prompt", "corpus", "paper", "report", "instruction", "script", "rule", "log", "narrative", "story", "caption", "spec", "code", "write", "response", "draft", "form", "template", "templates", "question", "format"],
  docs: ["document", "docs", "corpus", "files", "paper", "collection", "batch", "dataset", "library", "repository", "prompts", "samples", "history", "screenshots", "records", "memory", "events", "bank", "slots", "stream", "episode", "episodes"],
  microscope: ["analyze", "analysis", "inspect", "examine", "diagnose", "study", "measure", "probe", "research", "scientific", "experiment", "detect", "verify", "test", "sufficiency", "certification", "oracle", "audit", "eval", "evaluation"],
  camera: ["camera", "photo", "capture", "view", "viewpoint", "pose", "image", "frame", "snapshot", "render", "photographs", "perspective", "panoramic", "query", "ray", "rays", "skew", "residual", "frustum", "intrinsics", "extrinsics", "anchor"],
  image: ["image", "picture", "photo", "img", "visual", "frame", "render", "pixel", "bitmap", "screenshot", "depth", "panorama", "panoramic", "color", "rgb", "texture"],
  video: ["video", "frame", "frames", "clip", "sequence", "movie", "rollout", "motion", "animation", "trajectory", "view", "perspective", "panorama", "panoramic", "generation", "completion", "chunk", "roll", "actions", "temporal", "time"],
  globe: ["web", "internet", "global", "world", "online", "language", "multilingual", "environment", "browser", "world", "geography", "region", "benchmark", "open","environment","observation","loop","action","browser","online","internet","search","knowledge",],
  browser: ["browser", "web", "page", "ui", "interface", "gui", "screen", "website", "app", "window", "html", "world", "environment", "click", "dialog"],
  phone: ["phone", "mobile", "device", "app", "client", "edge", "gui", "screen", "interaction", "touch"],
  terminal: ["terminal", "shell", "command", "code", "cli", "execute", "run", "script", "program", "bash", "sandbox", "world", "html", "kernel", "triton", "gpu", "fused"],
  code: ["code", "program", "script", "function", "source", "snippet", "implementation", "html", "algorithm", "world", "repos", "worlds", "programs", "syntax", "sandbox", "symbolic", "regression", "expression"],
  chip: ["chip", "gpu", "hardware", "accelerator", "device", "fpga", "tpu", "compute", "on-device", "alu", "memory", "kernel", "hbm", "dram", "latency", "bandwidth", "fused", "triton"],
  cloud: ["cloud", "server", "hosted", "api", "service", "remote", "infrastructure", "deploy", "external", "online", "host"],
  map: ["map", "location", "spatial", "layout", "region", "navigation", "scene", "environment", "geography", "world", "grid", "bird", "invariant", "symmetries", "space", "topology", "layout"],
  compass: ["navigate", "exploration", "direction", "search", "orient", "heading", "route", "path", "plan", "coordinate", "sampling", "trajectory", "stage", "horizon", "step"],
  cube: ["3d", "cube", "voxel", "volume", "box", "tensor", "block", "gaussian", "gaussians", "scene", "geometry", "shape", "world", "frame", "point", "points", "surfel", "surfels", "reconstruct", "depth", "mesh", "space"],
  layers: ["layer", "stack", "levels", "depth", "hierarchy", "blocks", "multi-layer", "nested", "stages", "layers", "frozen", "frozen","head","heads","multi","joint","layer","posterior","rule","depth","scaling",],
  stack: ["stack", "layers", "blocks", "stacked", "pile", "depth", "nested", "stack", "cards", "frames", "history"],
  atom: ["atom", "quantum", "molecule", "physics", "chemistry", "nuclear", "particle", "symbolic", "symmetry", "invariant", "symmetries"],
  dna: ["dna", "biology", "gene", "genetic", "protein", "sequence", "bio", "evolution", "mutation", "genome"],
  molecule: ["molecule", "chemistry", "atom", "bond", "molecular", "drug", "protein", "compound", "reaction", "physics","carbon","aldehyde","organic","question","step","compound","reaction","bond",],
  cart: ["cart", "buy", "purchase", "shop", "retail", "e-commerce", "order", "product", "item", "recommend", "basket", "商品", "购物"],
  credit_card: ["payment", "transaction", "credit", "card", "finance", "billing", "purchase", "fraud", "spend", "cost", "budget", "credit", "credit"],
  truck: ["transport", "deliver", "logistics", "move", "ship", "route", "vehicle", "distribution", "driving", "traffic", "fleet"],
  home: ["home", "indoor", "house", "room", "domestic", "residence", "environment", "kitchen", "apartment", "living", "habitat", "scene"],
  factory: ["factory", "industrial", "manufacturing", "production", "plant", "pipeline", "workflow", "machining", "assembly", "world", "engine"],
  building: ["building", "institution", "enterprise", "company", "organization", "office", "bank", "library", "museum", "campus"],
  graduation: ["learn", "training", "student", "teacher", "distill", "knowledge", "education", "curriculum", "academic", "pretrain", "teach", "learned", "meta", "finetune", "lora"],
  book: ["book", "knowledge", "literature", "corpus", "textbook", "theory", "paper", "reference", "read", "memory", "document", "docs", "manual", "review", "survey"],
  mic: ["mic", "speech", "voice", "audio", "speak", "record", "dictation", "asr", "transcribe", "utterance"],
  music: ["audio", "speech", "music", "sound", "voice", "acoustic", "waveform", "signal", "tts", "asr", "codec", "ecapa", "tdnn", "speaker", "window", "causal", "waveform"],
  pie: ["pie", "distribution", "proportion", "share", "ratio", "breakdown", "composition", "percent", "allocation", "mixture", "mixture"],
  table: ["table", "rows", "columns", "spreadsheet", "records", "tabular", "data", "cells", "matrix", "bank", "slots", "index"],
  gavel: ["legal", "law", "regulation", "policy", "rule", "judge", "governance", "compliance", "court", "audit", "verdict", "format", "question"],
  scale: ["balance", "invariant", "symmetry", "symmetries", "conservation", "scaling", "ratio", "law", "principle", "equivariant", "normalize", "measure", "metric", "bias", "fairness", "parity", "utility", "scorer", "score", "compare", "action", "space", "symmetric"],
  puzzle: ["puzzle", "compose", "combine", "merge", "assemble", "modular", "component", "integrate", "synergy", "joint", "unify", "unified", "consistency", "transferable"],
  magnet: ["attract", "pull", "retrieve", "magnetic", "gather", "collect", "select", "recall", "capture", "retrieve", "retrieval", "mine", "mining"],
  translate: ["translate", "translation", "multilingual", "language", "cross-lingual", "bilingual", "alignment", "english", "chinese"],
  droplet: ["water", "fluid", "liquid", "drop", "droplet", "diffusion", "noise", "flow", "denoise", "spray", "moisture", "gaussian", "epsilon", "sigma", "prior", "scheduler", "schedule"],
  box: ["box", "package", "container", "module", "tensor", "block", "slab", "cube", "volume", "3d"],
  send: ["send", "submit", "dispatch", "transmit", "emit", "output", "forward", "push", "action", "request", "handoff"],
};

export const ILLUSTRATION_SEMANTICS = {
  robot: ["robot", "agent", "actor", "embodied", "manipulation", "arm", "cua", "drone", "vehicle", "controller", "execute", "action", "actions", "replan", "rollout", "policy", "robottwin", "libero"],
  book: ["book", "knowledge", "literature", "corpus", "textbook", "theory", "paper", "reference", "read", "memory"],
  network: ["network", "graph", "tree", "topology", "relation", "node", "mesh", "connectivity", "graph", "merge", "dual", "reference", "association", "backbone", "attention", "encoder","swarm","communication","topology","agent","agents","nodes",],
  search_tree: ["tree", "search", "candidate", "draft", "branch", "beam", "speculative", "node", "nodes", "echo", "rollout", "trajectory", "expand", "expansion"],
  document: ["document", "text", "file", "prompt", "report", "paper", "corpus", "doc", "draft", "snippet", "template", "templates", "form", "forms", "chunk", "instruction", "question","history","interaction","task","constraint","constraints","budget","rule","posterior","transcript","episode","trajectory",],
  database: ["database", "memory", "cache", "bank", "store", "storage", "state", "index", "retrieve", "pool", "slots", "buffer", "ring", "overwrite", "sink", "sinks", "kv", "hbm", "persistent", "fifo", "queue", "event", "events", "retain", "retained","dataset","offline","diverse","data","batch","replay","expert",,"task","budget","constraint","constraints"],
  brain: ["reasoning", "knowledge", "think", "agent", "policy", "planner", "cognition", "world", "insight", "belief", "symbolic", "regression", "qwen", "llm", "vlm", "frozen", "prior", "stable", "reuse", "reuses", "utility", "readout"],
  magnifier: ["search", "retrieve", "query", "lookup", "find", "scan", "knn", "nearest", "mine", "acquisition", "sufficiency", "certification", "audit", "verify", "select", "selection", "valley", "candidate", "candidates"],
  lightbulb: ["idea", "insight", "intuition", "motivation", "concept", "hypothesis", "explain", "interpret", "propose", "operation", "question"],
  chart: ["chart", "bar", "bars", "metric", "score", "cost", "alu", "psnr", "accuracy", "performance", "result", "pareto", "frontier", "horizon", "budget", "latency", "gain", "ratio", "percent", "throughput", "memory", "speedup","transition","dynamics","reward","trend","loss","return","throughput","memory","alu","tokens",],
  gear: ["optimize", "optimization", "train", "training", "update", "tune", "config", "process", "mechanism", "engine", "system", "pipeline", "solve", "solver", "flow", "ode", "euler", "integrate", "velocity", "field", "wam", "frozen", "nfe", "model", "network", "compute", "step", "bootstrap", "learned"],
  cloud: ["cloud", "server", "hosted", "api", "service", "remote", "infrastructure"],
  server: ["server", "rack", "hosted", "api", "service", "compute", "cluster", "infrastructure", "gpu", "hbm", "memory", "kernel"],
  user: ["user", "human", "people", "person", "annotator", "worker", "client", "subject", "expert", "agent", "robot", "actor", "embodied"],
  folder: ["folder", "directory", "data", "dataset", "files", "storage", "collection", "repository", "corpus", "bank", "pool"],
  flask: ["chemistry", "experiment", "scientific", "lab", "molecule", "synthesis", "simulation", "reaction", "physics", "symbolic", "world", "noise", "diffusion", "prior", "gaussian"],
  quadrant: ["quadrant", "matrix", "grid", "2d", "axis", "plane", "space", "patch"],
  radial: ["radial", "taxonomy", "taxonomies", "category", "categories", "cluster", "branches", "radial", "class", "classes","graph","dag","directed","acyclic","hierarchy","tree",],
  stack_cards: ["stack", "cards", "history", "memory", "retained", "cached", "context", "buffer", "slots", "frames", "keyframe", "keyframes", "pool", "bank", "kv", "target","document","documents","retrieved","items","cards","context","examples","samples","data","training","depth","problems","similar","heads",],
  photo_frame: ["photo", "image", "picture", "frame", "screenshot", "render", "view", "panorama", "scene", "rgb", "texture"],
  render_grid: ["grid", "patch", "render", "view", "views", "panorama", "image", "frame", "frames", "tile", "matrix", "keyframe", "keyframes", "history", "stage", "match", "association", "renderings", "anchored", "candidate", "candidates", "top-m", "short-range", "depth","observation","observations","screenshot","video","generator","reward","rollout","noise","sample","samples","latent","epsilon","perturb","diffusion","corrupt","draft","obs",],
  waveform: ["waveform", "audio", "speech", "signal", "wave", "sound", "voice", "window", "causal", "spectral", "spectrogram", "codec", "frozen", "encoder", "conv","streaming","mixture","stream","expert","moe",],
  point_cloud: ["point", "points", "cloud", "gaussian", "gaussians", "surfel", "surfels", "geometry", "depth", "3d", "scene", "reconstruct", "triangulate", "back-project", "backproject", "erp", "ray", "rays", "projection", "update", "raster", "z-buffer", "frustum"],
  matrix: ["matrix", "attention", "heatmap", "grid", "tensor", "feature", "weights", "affinity", "confidence", "score", "diagonal", "valley", "map", "maps", "similarity","rule","transition","gated","delta","graph","adjacency","state","update","connected",],
  file_stack: ["file", "files", "stack", "documents", "doc", "batch", "corpus", "records", "reference", "weight", "weights", "prompts", "samples"],
  agent_doc: ["agent", "robot", "assistant", "cua", "document", "tool", "actor", "echo", "trajectory", "tree"],
  doc_row: ["document", "documents", "row", "corpus", "candidates", "records", "responses", "history", "batch", "reference", "samples", "draft", "drafts", "tree", "echo"],
  molecule: ["molecule", "chemistry", "atom", "bond", "molecular", "drug", "protein", "compound", "reaction","carbon","aldehyde","organic","question","step","compound","reaction","bond",],
  code_window: ["code", "program", "script", "terminal", "world", "html", "implementation", "function", "sandbox"],
  ui_window: ["window", "ui", "gui", "screen", "screenshot", "interface", "page", "browser", "app", "dialog", "released", "changed", "poll", "click", "viewer", "render","observation","obs",],
  doc_stack: ["document", "documents", "stack", "corpus", "draft", "history", "records", "responses", "samples", "reference", "batch", "weight", "weights", "tree", "echo"],
  pcap_stack: ["pcap", "packet", "packets", "traffic", "network", "capture", "trace", "log"],
  packet_dots: ["packet", "packets", "traffic", "tokens", "dots", "frames", "samples", "chunks", "tokens", "diffusion", "noise", "steps", "timesteps"],
};

// Role badges annotate a module's attribute rather than naming a subject; they are checked against
// the whole figure vocabulary (legend, labels, evidence header) instead of one neighbour label.
export const ROLE_SEMANTICS = {
  gear: ["trainable", "train", "trained", "training", "optimize", "optimizer", "update", "tune", "lora", "adapt", "learn", "finetune", "params", "weights", "gradient", "frozen", "update"],
  flame: ["trainable", "train", "trained", "training", "learn", "finetune", "lora", "adapt", "hot", "active", "update", "frozen","head","heads","branch","student","adapter","block","expert","new",],
  snowflake: ["frozen", "freeze", "static", "fixed", "pretrained", "cold", "stop-grad", "nograd", "frozen", "fixed", "unchanged","original","base","backbone","encoder","teacher","clip","t5","vae","vit",],
  lock: ["frozen", "freeze", "fixed", "private", "secure", "lock", "locked", "secret", "shared", "guard", "privacy", "access", "frozen","privileged","anchor","base",],
  lightning: ["fast", "faster", "speed", "speedup", "few-step", "one-step", "nfe", "quick", "rapid", "efficient", "accelerate", "instant", "low-latency", "kernel", "fused", "triton", "early", "prefill", "speculative", "budget", "latency", "closed-form", "closed", "analytic", "solution", "solver", "direct", "one-shot", "single-step","closed-form","closed","analytic","solution","solver","direct","one-shot","single-step","draft","drafter",],
  star: ["best", "quality", "key", "selected", "top", "highlight", "sota", "important", "critical"],
  eye: ["observe", "observation", "obs", "view", "vision", "visual", "perceive", "perception", "attention", "supervise", "supervision", "render", "visible", "gaze", "watch", "look", "depth", "query", "camera"],
  shield: ["safety", "safe", "guard", "gate", "protect", "robust", "security", "defense", "filter", "constrain", "constraint", "verify", "valid", "validation", "certification", "certified", "sufficiency", "block", "阻断", "安全"],
  filter: ["filter", "select", "selected", "selection", "threshold", "prune", "gate", "rank", "top-k", "keep", "screen", "mask", "discard", "valley", "candidate", "candidates", "sufficiency", "certification"],
  sync: ["sync", "align", "alignment", "update", "refresh", "feedback", "loop", "iterate", "exchange", "share", "mirror", "replay", "cycle", "repeat", "init", "pretrained", "frozen", "stable", "reuse", "reuses", "dual"],
  refresh: ["refresh", "update", "iterate", "iterative", "loop", "repeat", "retry", "sync", "reload", "re-entry", "reset", "reenter", "inject", "rollout", "cycle", "restart", "re-enter", "flow", "sigma", "noise", "prior", "replan", "diffusion", "denoise", "denoising", "conditioning"],
  sliders: ["tune", "tunable", "adjust", "config", "threshold", "hyperparameter", "control", "knob", "schedule", "gate", "decay", "scale", "beta", "gamma", "residual", "weight", "ratio", "ρ", "budget", "horizon"],
  merge: ["merge", "combine", "fuse", "fused", "union", "concat", "join", "aggregate", "mix", "blend", "sum", "unify", "unified", "softmax", "convex", "joint"],
  warn: ["warn", "warning", "alert", "risk", "error", "hazard", "fail", "collapse", "overflow", "violate", "unsafe", "caution", "danger", "toxic", "mass", "loss", "degrad", "skew","violation",],
  target: ["target", "goal", "objective", "oracle", "label", "ground", "desired", "reference", "credit", "reward", "precision", "aim", "optimum", "optimal", "offline", "verify", "verifier", "frontier"],
  pin: ["anchor", "anchored", "pin", "fix", "point", "location", "position", "keyframe", "landmark", "coordinate", "reference", "ground", "shared"],
  recycle: ["recycle", "reuse", "replay", "loop", "rollback", "re-entry", "refresh", "repeat", "feedback", "recur", "draft", "cancel", "restart", "recycle"],
  scissors: ["cut", "prune", "trim", "split", "crop", "clip", "compress", "reduce", "shorten", "truncate", "select", "prefix", "suffix", "chunk"],
  wrench: ["fix", "repair", "tune", "adjust", "calibrate", "configure", "debug", "patch", "modify", "optimizer", "update", "tool"],
  rocket: ["launch", "deploy", "boost", "fast", "speed", "scale", "accelerate", "ship", "efficient", "bootstrap", "init", "start"],
  sparkles: ["generate", "generation", "generated", "enhance", "refine", "polish", "synthesize", "synthesis", "produce", "decode", "emit", "diffusion", "render", "panorama", "revise", "edit"],
  shuffle: ["shuffle", "random", "permute", "sample", "sampling", "stochastic", "mix", "reorder", "interleave", "dropout", "noise", "epsilon", "gaussian", "draft"],
  users: ["users", "user", "group", "crowd", "multi", "team", "community", "population", "batch", "parallel", "workers", "agents", "agent", "multi-agent", "swarm"],
  send: ["send", "submit", "dispatch", "transmit", "emit", "output", "forward", "push", "action", "request", "handoff", "commit", "append"],
  copy: ["copy", "duplicate", "replicate", "clone", "repeat", "mirror", "memory", "cache", "snapshot", "retain", "retained", "reuse"],
  play: ["play", "start", "run", "execute", "begin", "launch", "resume", "rollout", "generate", "decode", "trial", "replan", "loop", "frame", "frames", "video", "episode", "stream", "clip", "sequence"],
  link: ["link", "chain", "connect", "join", "coupling", "bind", "attach", "pair", "reference", "associate", "association", "dual", "dual-ref"],
  bell: ["notify", "notification", "alert", "alarm", "trigger", "event", "wake", "signal", "call"],
  calendar: ["date", "schedule", "day", "time", "epoch", "round", "iteration", "step", "timeline", "horizon", "frame", "frames", "chunk", "t"],
  hourglass: ["time", "latency", "wait", "delay", "poll", "schedule", "step", "timestep", "horizon", "duration", "timeout", "clock", "second", "iteration", "timeline", "temporal", "round", "early", "late", "stale", "prior", "readout", "frame", "frames"],
  tag: ["tag", "label", "class", "category", "entity", "annotation", "type", "attribute", "name", "format"],
  list: ["list", "enumerate", "items", "candidates", "buffer", "queue", "set", "pool", "slots", "index", "sequence", "tokens", "events", "bank", "fifo", "stream", "rows","select","option","options","action","actions","steps",],
  grid: ["grid", "matrix", "patch", "tile", "cell", "table", "layout", "spatial", "tokens", "views", "panorama", "keyframes", "frames", "render", "view", "association", "stage"],
  package: ["package", "module", "bundle", "install", "distribution", "library", "dependency", "kit", "container", "skill", "tool"],
  hand: ["hand", "manual", "human", "annotate", "interact", "gesture", "grasp", "touch", "pick", "help", "human-in-the-loop", "label", "labeling"],
  clipboard: ["clipboard", "checklist", "log", "record", "task", "plan", "todo", "note", "form", "evaluation", "tracking", "criterion", "format", "question","prediction","predictions","top-k","select","option","options",],
  flag: ["flag", "milestone", "stage", "finish", "final", "end", "mark", "checkpoint", "commit", "start", "stop", "done"],
  question: ["question", "unknown", "query", "why", "how", "uncertainty", "hypothesis", "probe", "ambigu", "unlabeled", "open", "format", "multiple", "true/false"],
  q_bubble: ["question", "query", "ask", "answer", "qa", "dialog", "prompt", "respond", "response", "why", "how", "readout", "format", "open", "multiple", "true/false", "sentences", "lengthen"],
  bulb: ["idea", "insight", "intuition", "motivation", "concept", "hypothesis", "explain", "interpret", "reason", "propose", "operation", "question", "format", "lengthen", "open","objective","objectives","goal","design",],
  pencil: ["edit", "revise", "rewrite", "annotate", "write", "draft", "compose", "author", "prompt", "modify", "update", "customize", "label", "caption", "revised","step","single","token","decode",],
  thumbs_up: ["good", "positive", "accept", "prefer", "win", "keep", "right", "correct", "high", "support", "pass", "accept"],
  thumbs_down: ["bad", "negative", "reject", "drop", "wrong", "incorrect", "low", "discard", "fail", "released", "cancel", "stopped", "skip"],
  trophy: ["best", "win", "reward", "score", "success", "achieve", "top", "sota", "quality", "performance", "evaluation", "benchmark", "result", "accuracy", "improve", "gain", "pareto", "fidelity", "psnr", "utility"],
  search: ["search", "retrieve", "retrieval", "query", "lookup", "find", "scan", "explore", "beam", "sample", "sampling", "active", "acquisition", "knn", "nearest", "mine", "mining", "selection"],
  doc_search: ["search", "retrieve", "retrieval", "query", "lookup", "index", "find", "match", "knn", "nearest", "candidate", "candidates", "rank", "recall", "mine", "mining", "echo", "tree", "sufficiency"],
  checklist: ["checklist", "check", "verify", "validation", "test", "criteria", "rubric", "audit", "eval", "evaluation", "protocol", "plan", "spec", "requirements", "steps", "format", "operation"],
  tools: ["tool", "tooling", "build", "engineering", "implement", "system", "pipeline", "framework", "construction", "assembly", "runtime", "infrastructure", "workbench"],
  hazard: ["hazard", "risk", "danger", "toxic", "harmful", "attack", "adversarial", "jailbreak", "unsafe", "poison", "trojan", "backdoor", "safety"],
  bug: ["bug", "error", "failure", "fault", "defect", "debug", "attack", "adversarial", "corrupt", "noisy", "mistake", "misread", "skew"],
  stop_octagon: ["stop", "halt", "terminate", "end", "brake", "pause", "guard", "block", "cancel", "empty", "settlement", "fail"],
  unlock: ["unlock", "open", "free", "enable", "accessible", "allow", "release", "public"],
  key: ["key", "key-value", "kv", "cache", "secret", "unlock", "access", "password", "token", "tokens", "anchor"],
  mail: ["mail", "email", "message", "inbox", "send", "notification", "request", "response"],
  chat: ["chat", "dialog", "dialogue", "conversation", "message", "response", "reply", "turn", "assistant", "talk", "utterance", "format", "question"],
  download: ["download", "fetch", "ingest", "import", "load", "receive", "input", "pull", "read", "encode"],
  upload: ["upload", "push", "send", "export", "output", "publish", "submit", "write", "store", "save", "decode"],
  folder: ["folder", "directory", "data", "dataset", "files", "storage", "collection", "repository", "corpus", "buffer", "cache", "bank", "pool"],
  wifi: ["wireless", "signal", "communication", "network", "connect", "transmission", "remote", "online", "stream", "streaming"],
  battery: ["energy", "power", "budget", "cost", "resource", "compute", "consumption", "vram", "memory", "limit", "allocation", "nfe", "flops", "tokens", "alu", "latency", "bandwidth"],
  angry: ["angry", "frustration", "emotion", "sentiment", "negative", "mood", "toxic", "hate"],
  heart: ["love", "like", "affect", "sentiment", "emotion", "preference", "health", "care", "human"],
  lock_open: ["open", "unlock", "free", "access", "public"],
};

export const GENERIC_KINDS = new Set(["step_badge", "tick", "cross", "check", "plus_badge", "plus", "dot", "circle", "arrow"]);

export function tokenizeText(s) {
  return String(s || "").toLowerCase().split(/[^a-z0-9\u4e00-\u9fff]+/).filter((t) => t.length >= 2);
}

export function stemToken(t) {
  if (t.length > 4 && /ies$/.test(t)) return t.slice(0, -3) + "y";
  if (t.length > 4 && /(ses|xes|zes|ches|shes)$/.test(t)) return t.slice(0, -2);
  if (t.length > 3 && /s$/.test(t) && !/ss$/.test(t)) return t.slice(0, -1);
  if (t.length > 5 && /ing$/.test(t)) return t.slice(0, -3);
  if (t.length > 4 && /ed$/.test(t)) return t.slice(0, -2);
  return t;
}

// A keyword matches a text token when the stems are equal or one is a >=5 char prefix of the other.
// Hyphenated keywords ("few-step", "re-entry", "low-latency") are matched as adjacent token pairs so
// "few-step" hits "few-step sampling" without "step" matching every "step"; parts of >=5 chars also
// count on their own ("re-entry" -> "entry").
function keywordStems(key) {
  const low = String(key).toLowerCase();
  const parts = low.split(/[^a-z0-9\u4e00-\u9fff]+/).filter(Boolean);
  const stems = parts.map(stemToken);
  return {
    words: parts.length === 1 ? (parts[0].length >= 2 ? stems : []) : stems.filter((x) => x.length >= 5),
    phrase: parts.length > 1 ? stems.join("-") : null,
  };
}

export function keywordHit(kind, text, table = ICON_SEMANTICS) {
  const keys = table[kind] || ROLE_SEMANTICS[kind];
  if (!keys) return true;
  const toks = tokenizeText(text).map(stemToken);
  if (!toks.length) return false;
  const phrases = new Set();
  for (let i = 0; i + 1 < toks.length; i++) phrases.add(toks[i] + "-" + toks[i + 1]);
  const words = new Set();
  for (const k of keys) {
    const { words: ws, phrase } = keywordStems(k);
    for (const w of ws) words.add(w);
    if (phrase && phrases.has(phrase)) return true;
  }
  for (const t of toks) {
    for (const k of words) {
      if (t === k) return true;
      if (t.length >= 5 && k.length >= 5 && (t.startsWith(k) || k.startsWith(t))) return true;
    }
  }
  return false;
}
