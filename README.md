<a name="top"></a>

<p align="center">
  <a href="https://skillnet.openkg.cn/"><img src="assets/skillnet-readme/banner-en.png" alt="SkillNet" width="900"></a>
</p>

<p align="center">
  <strong>An open catalog of 500,000+ agent skills with a Python SDK and CLI.</strong>
</p>

<p align="center">
  <a href="https://pypi.org/project/skillnet-ai/"><img src="https://img.shields.io/pypi/v/skillnet-ai" height="22" alt="PyPI version of skillnet-ai"></a>
  <a href="https://www.python.org/downloads/"><img src="https://img.shields.io/badge/Python-3.10%2B-3572A5" height="22" alt="Python 3.10+"></a>
  <a href="https://arxiv.org/abs/2603.04448"><img src="https://img.shields.io/badge/arXiv-2603.04448-B31B1B" height="22" alt="arXiv 2603.04448"></a>
  <a href="https://github.com/zjunlp/SkillNet/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-287D59" height="22" alt="MIT License"></a>
</p>

<p align="center">
  <a href="https://skillnet.openkg.cn/">Website</a> &nbsp;&nbsp; <a href="#demo">Demo</a> &nbsp;&nbsp; <a href="#quick-start">Quick start</a> &nbsp;&nbsp; <a href="#how">How it works</a> &nbsp;&nbsp; <a href="#local-ui">Local UI</a> &nbsp;&nbsp; <a href="#sdk">SDK &amp; CLI</a> &nbsp;&nbsp; <a href="#api">API</a> &nbsp;&nbsp; <a href="#agents">Agents</a> &nbsp;&nbsp; <a href="#research">Research</a> &nbsp;&nbsp; <a href="#projects">Projects</a> &nbsp;&nbsp; <a href="#news">News</a>
</p>

<p align="center">
  <b>English</b> &nbsp;&nbsp; <a href="README_zh.md">简体中文</a>
</p>

<a name="overview"></a>

## What can you do with SkillNet?

A **skill** teaches an agent how to perform a task. Each skill has its own folder with instructions in `SKILL.md` and optional scripts and reference files.

Build a local library by installing skills from the [public catalog](https://skillnet.openkg.cn/resources) or creating your own. Describe a task, and SkillNet recommends skills from your library and explains why each one fits.

<p align="center">
  <a href="#quick-start"><img src="assets/skillnet-readme/find-en.png" alt="Discover &amp; install  search  Find public skills by keyword or describe a task.  download  Save the full skill folder from GitHub to your machine." width="272"></a>
  <a href="#create"><img src="assets/skillnet-readme/write-en.png" alt="Create &amp; evaluate  create  Turn a prompt, document, repo or task history into a skill.  evaluate  Get five quality ratings and a reason for each." width="272"></a>
  <a href="#how"><img src="assets/skillnet-readme/select-en.png" alt="Analyze &amp; route  analyze  Build a local index and a graph of related skills.  route  Get matching local skills, their paths and reasons." width="272"></a>
</p>

<p align="center">
  <a href="https://skillnet.openkg.cn/package">Curated skill collections</a> &nbsp;&nbsp; <a href="https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md">Developer docs</a>
</p>

<a name="demo"></a>

## SkillNet in 26 seconds

https://github.com/user-attachments/assets/a18cf8a5-4842-4774-be75-5481d08e1ba3

[Download the original video (MP4)](https://github.com/zjunlp/SkillNet/raw/refs/heads/main/assets/media/skillnet.mp4)

<a name="news"></a>

## News

🧩 &nbsp;**2026-12-14** &nbsp; The optional [DeepSeek Harness plugin](https://github.com/zjunlp/SkillNet-dsh) [v1.0.0](https://www.npmjs.com/package/skillnet-dsh/v/1.0.0) lets you find skills in the sidebar and use them in chat.

🚀 &nbsp;**2026-11-02** &nbsp; [skillnet-ai 0.1.5](https://pypi.org/project/skillnet-ai/0.1.5/) adds [DeepSeek Harness](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#deepseek-harness-explorer) as a third routing backend for the SDK and CLI.

🔍 &nbsp;**2026-10-13** &nbsp; As of [0.1.4](https://pypi.org/project/skillnet-ai/0.1.4/), the SDK and CLI show the most relevant keyword matches first by default.

🚀 &nbsp;**2026-09-24** &nbsp; Run `skillnet ui` in [0.1.2](https://pypi.org/project/skillnet-ai/0.1.2/) to [browse skills locally](#local-ui), explore the graph and check the source for each connection.

📄 &nbsp;**2026-08-20** &nbsp; The [updated paper](https://arxiv.org/html/2603.04448v3) covers [SkillNet-Gym](https://github.com/zjunlp/SkillNet-Gym) for evaluation and [SkillNet-Fabric](https://github.com/zjunlp/SkillNet-Fabric) for routing with a task-specific Wiki.

🎉 &nbsp;**2026-07-11** &nbsp; Our [catalog](https://skillnet.openkg.cn/resources) now lists **over 500,000 GitHub skills**! We improved deduplication, expanded coverage of science and data analysis, and added local scenario graphs and skill orchestration.

🧩 &nbsp;**2026-03-26** &nbsp; You can now search for and install SkillNet skills in the [JiuwenClaw](https://github.com/zjunlp/SkillNet/blob/main/examples/JiuwenClaw/README.md) marketplace.

🧩 &nbsp;**2026-03-12** &nbsp; [CycleChain](https://github.com/CycleChain) released a community [MCP server](https://github.com/CycleChain/skillnet-mcp) so compatible agents can use SkillNet tools.

📄 &nbsp;**2026-03-04** &nbsp; Our paper [SkillNet: Create, Evaluate, and Connect AI Skills](https://arxiv.org/abs/2603.04448) is now on arXiv.

🧩 &nbsp;**2026-02-23** &nbsp; [OpenClaw](https://github.com/openclaw/openclaw) now includes SkillNet as a built-in skill for finding and reusing agent skills.

<a name="quick-start"></a>

## ⚡ Quick start

Search the [public catalog](https://skillnet.openkg.cn/resources) in your browser, or try a search in your terminal with Python 3.10+. Neither requires a model API key.

```bash
pip install skillnet-ai
skillnet search "code review" --limit 3
```

You’ll see up to three matches with their descriptions, sources and available ratings. Open a result to check the instructions, dependencies and license before you download it.

[Download and validate a skill](SKILLNET_GUIDE.md#install) or [search from Python](SKILLNET_GUIDE.md#python-search).

Keep downloaded skills and [skills you create](#create) in the same local library. **How does an agent choose the right skills for a task?**

<a name="how"></a>

## How SkillNet works

**Search** finds skills in the public catalog. **Routing** selects skills you already have. It considers the tools each skill requires and whether one skill produces what another needs.

<p align="center">
  <img src="assets/skillnet-readme/how-en.png" alt="Public skills, repositories, documents and task histories feed a local index. Task routing returns selected skills with reasons." width="900">
</p>

1. **Index your library.** `analyze` reads the local skill files and records their inputs, outputs and constraints. It builds a relationship graph, a search index and a Wiki. Rebuild the index when the files change.
2. **Choose skills for a task.** `route` searches this index and returns the names, paths and reasons for its recommendations. Your agent decides which skills to run and in what order.

To inspect the connections, open the [local UI](#local-ui). To build an index and route a task in code, see the [Python example](#routing).

<a name="local-ui"></a>

## Explore your library locally

Browse skill files, follow a connection in the graph and check the lines that explain it. Viewing a saved graph requires no model key.

```bash
pip install "skillnet-ai[ui]"
skillnet ui
```

<p align="center">
  <img src="assets/skillnet-readme/workbench-en.png" alt="Preview of a local library with nine skills and links from an outline to article and slide creation." width="900">
</p>

**The screenshot shows the [workbench built from source](skillnet-ai/src/skillnet_ai/web/ui/README.md#develop-and-build).** Release 0.1.5 lets you browse skills and graphs. The new workbench also lets you review GitHub packages before installing them, write drafts and confirm when to use your configured models to generate, evaluate or analyze skills.

To try the graph, [download the sample library](assets/skillnet-readme/Workspace.json) and import it in the [local UI](http://127.0.0.1:8765).

[Load your own skills](SKILLNET_GUIDE.md#browse) &nbsp;&nbsp; [Compare two routing decisions](SKILLNET_GUIDE.md#examples)

<a name="sdk"></a>

## Python SDK and CLI

The Python SDK and CLI support all six operations. Start with `analyze` if your skills are already on disk. Each command below is an independent example.

| Method | Purpose | CLI example |
| --- | --- | --- |
| [`search`](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#search) | Search public skills | `skillnet search "writing" --limit 3` |
| [`download`](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#download) | Install a skill folder | `skillnet download <url> -d ./my_skills` |
| [`create`](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#create) | Generate a skill | `skillnet create --prompt "Draft release notes" -d ./my_skills` |
| [`evaluate`](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#evaluate) | Review skill quality | `skillnet evaluate ./my_skills/skillnet` |
| [`analyze`](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#analyze) | Build a local index | `skillnet analyze ./my_skills` |
| [`route`](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#route) | Select skills for a task | `skillnet route "Review this patch" --index-dir ./my_skills/.skillnet` |

If `skillnet` is missing from your PATH, use `python -m skillnet_ai`. Run `skillnet <command> --help` to see options. For scripts, add `--json` to get `ok`, `data` and `error` on stdout. Logs go to stderr.

<a name="create"></a>

### Create and evaluate your own skills

Describe a task or provide a repository, document or execution trace. `create` turns that input into a skill. `evaluate` reviews the instructions and supporting files without running the scripts. It explains its ratings for safety, completeness, executability, maintainability and cost awareness.

[Create and evaluate skills in Python](SKILLNET_GUIDE.md#create)

<a name="routing"></a>

### Analyze and route with Python

Reuse one index across tasks. A query returns up to `k` skills and may return no match. [Configure the model, embeddings and routing backend](#configuration) before routing a task.

[Build an index and route a task in Python](SKILLNET_GUIDE.md#route)

<a name="configuration"></a>

### Installation and configuration

Search, public downloads, local validation and browsing saved results require no model API key. For model-backed features, install the extras you need.

| Operation | Requirements |
| --- | --- |
| Create and evaluate | An OpenAI-compatible Chat Completions endpoint. |
| Analyze | `skillnet-ai[graph]`, a chat model, and an embedding endpoint. |
| Route | The embedding endpoint used to build the index and one Explorer backend. Install `[graph,claude]`, `[graph,codex]` or `[graph,dsh]`. |

[Setup commands and environment variables](SKILLNET_GUIDE.md#configure)

[Python SDK](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#python-sdk) &nbsp;&nbsp; [CLI reference](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#cli) &nbsp;&nbsp; [Installation options](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#installation)

<a name="api"></a>

## REST API

Query the public catalog without an account or a Python installation. The public endpoint below uses HTTP. Use public search terms only.

```bash
curl "http://api-skillnet.openkg.cn/v1/search?q=writing&limit=3"
```

[Search parameters and semantic queries](SKILLNET_GUIDE.md#rest)

<a name="agents"></a>

## Use SkillNet in an agent

Install the [SkillNet skill](https://github.com/zjunlp/SkillNet/tree/main/skills/skillnet) to let an agent call all six operations. Copy the entire folder with its scripts and references, then make sure the agent can run the CLI. [Setup and troubleshooting](https://github.com/zjunlp/SkillNet/blob/main/skills/skillnet/references/setup.md).

| Host | Where to start |
| --- | --- |
| Claude Code, Codex and other compatible agents | [Installation by host](https://github.com/zjunlp/SkillNet/blob/main/skills/skillnet/references/platforms.md) &nbsp;&nbsp; [Claude Code demo](https://github.com/zjunlp/SkillNet/blob/main/assets/media/claude-code-demo.mp4) |
| OpenClaw | [SkillNet in OpenClaw](https://github.com/zjunlp/SkillNet/blob/main/assets/media/openclaw-demo.mp4) |
| JiuwenSwarm | Choose SkillNet in the [skill marketplace](https://github.com/openJiuwen-ai/jiuwenswarm/blob/develop/docs/en/Skills.md#install-from-skillnet). |
| DeepSeek Harness | [Optional sidebar and chat plugin](https://github.com/zjunlp/SkillNet-dsh#install-via-dsh) |
| MCP clients | Connect through the [community server](https://github.com/CycleChain/skillnet-mcp) maintained by CycleChain. |

[Set up the community MCP server](SKILLNET_GUIDE.md#mcp)

<a name="research"></a>

## 🔬 Research and benchmarks

In [<i>SkillNet: Create, Evaluate, and Connect AI Skills</i>](https://arxiv.org/html/2603.04448v3), we distilled expert trajectories into skill collections for three environments. We measured the average reward and the number of interaction steps when agents reused these skills on new tasks.

<p align="center">
  <img src="assets/skillnet-readme/bench-en.png" width="900" alt="Mean rewards with ReAct and with SkillNet on ALFWorld, WebShop and ScienceWorld">
</p>

Each environment uses its own skill collection. Higher rewards are better. [View the scores](SKILLNET_GUIDE.md#results).

[Full results](https://arxiv.org/html/2603.04448v3#S3.T1) &nbsp;&nbsp; [Experiment code and setup](https://github.com/zjunlp/SkillNet/tree/main/experiments) &nbsp;&nbsp; [Benchmark skills](https://github.com/zjunlp/SkillNet/tree/main/experiments/src/skills) &nbsp;&nbsp; [Hugging Face blog](https://huggingface.co/blog/xzwnlp/skillnet)

[Run the benchmark scripts](SKILLNET_GUIDE.md#runs) &nbsp;&nbsp; [Examples and notebooks](SKILLNET_GUIDE.md#notebooks)

<a name="projects"></a>

## 🧩 Sister projects

- [**SkillNet-Gym**](https://github.com/zjunlp/SkillNet-Gym) tests how agents build and combine skills on executable tasks. [Explore the benchmark →](https://skillnet.openkg.cn/skillgym)
- [**SkillNet-Fabric**](https://github.com/zjunlp/SkillNet-Fabric) uses a task-specific Wiki to select skills from a large library. [Watch the routing demo →](https://skillnet.openkg.cn/skillfabric)
- [**SkillNet-DSH**](https://github.com/zjunlp/SkillNet-dsh) is an optional DeepSeek Harness plugin for finding skills and using them in chat. [Install the plugin →](https://github.com/zjunlp/SkillNet-dsh#quick-start)

<a name="community"></a>

## Roadmap and contributions

- Test routing across more local libraries and extend SkillNet-Fabric to search across collections.
- Improve skill evaluation and regression tests, and curate more collections and routing Wikis.
- Expand the evaluation and training environments in SkillNet-Gym.

Contributions are welcome. [Report a problem](https://github.com/zjunlp/SkillNet/issues) with a minimal example, share a workflow, or submit a focused pull request. See the [development guide](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#contributing) for local setup and tests.

<a name="citation"></a>

## Citation

If you use SkillNet in your research or agent system, please cite the paper.

```bibtex
@article{liang2026skillnet,
  title={{SkillNet}: Create, Evaluate, and Connect {AI} Skills},
  author={Liang, Yuan and Zhong, Ruobin and Xu, Haoming and Jiang, Chen and Zhong, Yi and Fang, Runnan and Gu, Jia-Chen and Deng, Shumin and Yao, Yunzhi and Wang, Mengru and others},
  journal={arXiv preprint arXiv:2603.04448},
  year={2026}
}
```

---

SkillNet is licensed under [MIT](https://github.com/zjunlp/SkillNet/blob/main/LICENSE). External skills retain their own licenses. &nbsp;&nbsp; [Back to top ↑](#top)
