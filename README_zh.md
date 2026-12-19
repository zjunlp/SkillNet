<a name="top"></a>

<p align="center">
  <a href="https://skillnet.openkg.cn/"><img src="assets/skillnet-readme/banner-zh.png" alt="SkillNet" width="900"></a>
</p>

<p align="center">
  <strong>面向智能体的开放技能库，收录 50 多万个技能，提供 Python SDK 和命令行工具。</strong>
</p>

<p align="center">
  <a href="https://pypi.org/project/skillnet-ai/"><img src="https://img.shields.io/pypi/v/skillnet-ai" height="22" alt="PyPI version of skillnet-ai"></a>
  <a href="https://www.python.org/downloads/"><img src="https://img.shields.io/badge/Python-3.10%2B-3572A5" height="22" alt="Python 3.10+"></a>
  <a href="https://arxiv.org/abs/2603.04448"><img src="https://img.shields.io/badge/arXiv-2603.04448-B31B1B" height="22" alt="arXiv 2603.04448"></a>
  <a href="https://github.com/zjunlp/SkillNet/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-287D59" height="22" alt="MIT License"></a>
</p>

<p align="center">
  <a href="https://skillnet.openkg.cn/">官网</a> &nbsp;&nbsp; <a href="#demo">短片</a> &nbsp;&nbsp; <a href="#quick-start">快速开始</a> &nbsp;&nbsp; <a href="#how">工作原理</a> &nbsp;&nbsp; <a href="#local-ui">本地界面</a> &nbsp;&nbsp; <a href="#sdk">SDK 与 CLI</a> &nbsp;&nbsp; <a href="#api">API</a> &nbsp;&nbsp; <a href="#agents">智能体接入</a> &nbsp;&nbsp; <a href="#research">研究</a> &nbsp;&nbsp; <a href="#projects">兄弟项目</a> &nbsp;&nbsp; <a href="#news">项目动态</a>
</p>

<p align="center">
  <a href="README.md">English</a> &nbsp;&nbsp; <b>简体中文</b>
</p>

<a name="overview"></a>

## SkillNet 能帮你做什么？

一项**技能**告诉智能体如何完成一类任务。它保存在一个文件夹里，包含操作指南 `SKILL.md`，还可以附带脚本和参考资料。

你可以从[公共库](https://skillnet.openkg.cn/resources)安装技能，也可以把自己的工作方法写成技能。给出任务描述后，SkillNet 会从你的本地库中推荐合适的技能，并逐项说明理由。

<p align="center">
  <a href="#quick-start"><img src="assets/skillnet-readme/find-zh.png" alt="发现与安装  search  输入关键词或描述需求，查找公共库里的技能。  download  把技能说明、脚本和参考资料一起下载到本地。" width="272"></a>
  <a href="#create"><img src="assets/skillnet-readme/write-zh.png" alt="创建与评估  create  从需求、文档、仓库或执行记录生成技能。  evaluate  从安全性等五个维度评分，逐项说明理由。" width="272"></a>
  <a href="#how"><img src="assets/skillnet-readme/select-zh.png" alt="分析与路由  analyze  分析本地技能的能力和依赖，生成关系图和索引。  route  根据任务推荐本地技能，列出路径和推荐理由。" width="272"></a>
</p>

<p align="center">
  <a href="https://skillnet.openkg.cn/package">精选技能集</a> &nbsp;&nbsp; <a href="https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md">开发文档</a>
</p>

<a name="demo"></a>

## 26 秒了解 SkillNet

https://github.com/user-attachments/assets/a18cf8a5-4842-4774-be75-5481d08e1ba3

[下载原片（MP4）](https://github.com/zjunlp/SkillNet/raw/refs/heads/main/assets/media/skillnet.mp4)

<a name="news"></a>

## 项目动态

🧩 &nbsp;**2026-12-14** &nbsp; [DeepSeek Harness 可选插件](https://github.com/zjunlp/SkillNet-dsh)发布 [1.0.0 版](https://www.npmjs.com/package/skillnet-dsh/v/1.0.0)，可以在侧栏找技能，直接在对话中使用。

🚀 &nbsp;**2026-11-02** &nbsp; [skillnet-ai 0.1.5](https://pypi.org/project/skillnet-ai/0.1.5/) 新增第三种路由后端，SDK 和 CLI 都可以使用 [DeepSeek Harness](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#deepseek-harness-explorer)。

🔍 &nbsp;**2026-10-13** &nbsp; 从 [0.1.4 版](https://pypi.org/project/skillnet-ai/0.1.4/)开始，用 SDK 或 CLI 搜关键词，最相关的结果会优先显示。

🚀 &nbsp;**2026-09-24** &nbsp; [0.1.2 版](https://pypi.org/project/skillnet-ai/0.1.2/)带来了[本地界面](#local-ui)。运行 `skillnet ui` 就能浏览技能、查看关系图，沿着连线找到原文依据。

📄 &nbsp;**2026-08-20** &nbsp; [新版论文](https://arxiv.org/html/2603.04448v3)介绍了用于评估技能的 [SkillNet-Gym](https://github.com/zjunlp/SkillNet-Gym)，以及通过任务专属 Wiki 选择技能的 [SkillNet-Fabric](https://github.com/zjunlp/SkillNet-Fabric)。

🎉 &nbsp;**2026-07-11** &nbsp; [公共库](https://skillnet.openkg.cn/resources)收录的 GitHub 技能突破 **50 万个**！这次更新改进了去重，扩大了科研与数据分析的覆盖范围，还新增了本地场景图和技能编排功能。

🧩 &nbsp;**2026-03-26** &nbsp; 在 [JiuwenClaw](https://github.com/zjunlp/SkillNet/blob/main/examples/JiuwenClaw/README.md) 的技能市场里就能搜索和安装 SkillNet 技能了。

🧩 &nbsp;**2026-03-12** &nbsp; [CycleChain](https://github.com/CycleChain) 发布了社区版 [MCP 服务器](https://github.com/CycleChain/skillnet-mcp)，支持 MCP 的智能体可以直接调用 SkillNet 工具。

📄 &nbsp;**2026-03-04** &nbsp; 论文[《SkillNet：创建、评估和连接 AI 技能》](https://arxiv.org/abs/2603.04448)在 arXiv 发布。

🧩 &nbsp;**2026-02-23** &nbsp; [OpenClaw](https://github.com/openclaw/openclaw) 将 SkillNet 加入内置技能，智能体可以直接查找和复用技能。

<a name="quick-start"></a>

## ⚡ 快速开始

直接在[公共技能库](https://skillnet.openkg.cn/resources)里搜索，或用 Python 3.10 及以上版本运行下面两条命令。两种方式都无需模型密钥。

```bash
pip install skillnet-ai
skillnet search "code review" --limit 3
```

搜索结果会列出最多三个技能及其用途、来源和已有评分。下载前，打开技能链接，确认使用要求、依赖和许可。

[下载并验证技能](SKILLNET_GUIDE_zh.md#install)，或[通过 Python 搜索](SKILLNET_GUIDE_zh.md#python-search)。

下载的技能和[自己创建的技能](#create)可以放进同一个本地技能库。**接到任务时，智能体该选用哪些技能？**

<a name="how"></a>

## 工作原理

**搜索**帮你从公共库里找技能，**路由**帮你从本地库里选技能。选用时要考虑技能依赖哪些工具。如果任务需要多个技能，还得看上一个技能的输出能否满足下一个技能的输入要求。

<p align="center">
  <img src="assets/skillnet-readme/how-zh.png" alt="不同来源的技能经过分析形成索引。路由根据任务选出技能，并给出推荐理由。" width="900">
</p>

1. **分析技能库。** `analyze` 读取本地技能文件，整理输入、输出和使用条件，生成关系图、检索索引和 Wiki。修改技能后，重新分析即可更新索引。
2. **按任务选技能。** `route` 根据任务查询索引，返回推荐技能的名称、路径和入选理由。智能体据此决定调用哪些技能，以及按什么顺序执行。

想查看技能之间的关系，可以打开[本地界面](#local-ui)。要在代码里构建索引、按任务选择技能，可以查看 [Python 示例](#routing)。

<a name="local-ui"></a>

## 在本地浏览技能库

点击图中的连线，就能查看两个技能的关系，并回到技能文件里核对依据。浏览已有图谱无需模型密钥。

```bash
pip install "skillnet-ai[ui]"
skillnet ui
```

<p align="center">
  <img src="assets/skillnet-readme/workbench-en.png" alt="本地工作台预览，展示研究、写作和开发等九个技能及其关系。" width="900">
</p>

**图中为[从源码构建的工作台](skillnet-ai/src/skillnet_ai/web/ui/README.md#develop-and-build)。** 已发布的 0.1.5 版支持浏览技能和图谱。新版还可以在安装前检查 GitHub 技能包、编写草稿，并在确认后调用已配置的模型生成技能、评估质量或分析技能库。

想先看图，可以[下载示例技能库](assets/skillnet-readme/Workspace.json)，在[本地界面](http://127.0.0.1:8765)导入。

[加载自己的技能库](SKILLNET_GUIDE_zh.md#browse) &nbsp;&nbsp; [对比两次路由结果](SKILLNET_GUIDE_zh.md#examples)

<a name="sdk"></a>

## Python SDK 与命令行

Python 客户端和命令行都提供下面六项操作。如果已经有本地技能库，可以从 `analyze` 开始。下表中的命令是独立示例。

| 方法 | 功能 | 命令行示例 |
| --- | --- | --- |
| [`search`](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#search) | 搜索公共技能 | `skillnet search "writing" --limit 3` |
| [`download`](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#download) | 下载完整技能目录 | `skillnet download <url> -d ./my_skills` |
| [`create`](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#create) | 根据需求生成技能 | `skillnet create --prompt "Draft release notes" -d ./my_skills` |
| [`evaluate`](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#evaluate) | 进行五维评估 | `skillnet evaluate ./my_skills/skillnet` |
| [`analyze`](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#analyze) | 构建本地索引 | `skillnet analyze ./my_skills` |
| [`route`](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#route) | 按任务选择技能 | `skillnet route "Review this patch" --index-dir ./my_skills/.skillnet` |

如果终端找不到 `skillnet`，可改用 `python -m skillnet_ai`。执行 `skillnet <command> --help` 查看选项。脚本调用时加上 `--json`，标准输出会返回含 `ok`、`data`、`error` 的结构化结果，日志写入标准错误流。

<a name="create"></a>

### 创建与评估自己的技能

向 `create` 描述需求，或提供代码仓库、文档、执行记录中的一种，就能生成技能。`evaluate` 审阅技能说明和配套文件，无需运行脚本。你会看到安全性、完整性、可执行性、可维护性和成本意识五个维度的评分与理由。

[用 Python 创建和评估技能](SKILLNET_GUIDE_zh.md#create)

<a name="routing"></a>

### 在 Python 中按任务选择技能

同一个索引可以反复用于不同任务。一次查询最多返回 `k` 个技能，也可能没有匹配项。运行前请先[配置模型、嵌入服务与路由后端](#configuration)。

[用 Python 构建索引并选择技能](SKILLNET_GUIDE_zh.md#route)

<a name="configuration"></a>

### 安装与配置

搜索、公开下载、本地结构检查和浏览已有分析结果都无需模型密钥。其余功能可按需安装扩展并配置服务。

| 操作 | 运行条件 |
| --- | --- |
| 创建与评估 | 兼容 OpenAI Chat Completions 的模型服务。 |
| 分析关系 | `skillnet-ai[graph]`、对话模型和嵌入服务。 |
| 任务路由 | 沿用建索引时的嵌入服务，并配置一个 Explorer 后端。安装时选用 `[graph,claude]`、`[graph,codex]` 或 `[graph,dsh]`。 |

[配置命令和环境变量](SKILLNET_GUIDE_zh.md#configure)

[Python SDK](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#python-sdk) &nbsp;&nbsp; [命令行参考](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#cli) &nbsp;&nbsp; [安装选项](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#installation)

<a name="api"></a>

## REST API

无需账号，也无需安装 Python，即可通过公开接口检索技能。以下接口使用 HTTP，请只输入公开关键词。

```bash
curl "http://api-skillnet.openkg.cn/v1/search?q=writing&limit=3"
```

[检索参数与语义查询](SKILLNET_GUIDE_zh.md#rest)

<a name="agents"></a>

## 让智能体使用 SkillNet

安装 [SkillNet 技能](https://github.com/zjunlp/SkillNet/tree/main/skills/skillnet)后，智能体就可以调用上述六项操作。复制整个目录，保留脚本和参考资料，并确认智能体能运行 CLI。[安装与排错](https://github.com/zjunlp/SkillNet/blob/main/skills/skillnet/references/setup.md)。

| 使用环境 | 接入入口 |
| --- | --- |
| Claude Code、Codex 等智能体 | [分平台安装说明](https://github.com/zjunlp/SkillNet/blob/main/skills/skillnet/references/platforms.md) &nbsp;&nbsp; [Claude Code 演示](https://github.com/zjunlp/SkillNet/blob/main/assets/media/claude-code-demo.mp4) |
| OpenClaw | [查看使用演示](https://github.com/zjunlp/SkillNet/blob/main/assets/media/openclaw-demo.mp4) |
| JiuwenSwarm | 在[技能市场](https://github.com/openJiuwen-ai/jiuwenswarm/blob/develop/docs/en/Skills.md#install-from-skillnet)中选择 SkillNet。 |
| DeepSeek Harness | [可选的侧栏与对话插件](https://github.com/zjunlp/SkillNet-dsh#install-via-dsh) |
| MCP 客户端 | 通过 CycleChain 维护的[社区服务器](https://github.com/CycleChain/skillnet-mcp)接入。 |

[配置社区版 MCP 服务器](SKILLNET_GUIDE_zh.md#mcp)

<a name="research"></a>

## 🔬 研究与基准测试

在论文 [<i>《SkillNet：创建、评估和连接 AI 技能》</i>](https://arxiv.org/html/2603.04448v3) 中，我们从专家轨迹中提炼出针对三个环境的技能集，并在新任务上测量智能体复用这些技能后的平均奖励和交互步数。

<p align="center">
  <img src="assets/skillnet-readme/bench-zh.png" width="900" alt="ALFWorld、WebShop、ScienceWorld 中 ReAct 与加入 SkillNet 后的平均奖励">
</p>

实验使用特定任务的技能集，平均奖励越高越好。[查看数值表](SKILLNET_GUIDE_zh.md#results)

[完整结果](https://arxiv.org/html/2603.04448v3#S3.T1) &nbsp;&nbsp; [实验代码与环境](https://github.com/zjunlp/SkillNet/tree/main/experiments) &nbsp;&nbsp; [基准技能集](https://github.com/zjunlp/SkillNet/tree/main/experiments/src/skills) &nbsp;&nbsp; [Hugging Face 项目介绍](https://huggingface.co/blog/xzwnlp/skillnet)

[运行基准实验脚本](SKILLNET_GUIDE_zh.md#runs) &nbsp;&nbsp; [示例与笔记本](SKILLNET_GUIDE_zh.md#notebooks)

<a name="projects"></a>

## 🧩 兄弟项目

- [**SkillNet-Gym**](https://github.com/zjunlp/SkillNet-Gym) 用可执行的任务评测智能体创建和组合技能的能力。 [查看评测 →](https://skillnet.openkg.cn/skillgym)
- [**SkillNet-Fabric**](https://github.com/zjunlp/SkillNet-Fabric) 为当前任务生成专用 Wiki，从大型技能库中选出合适的技能。 [查看路由演示 →](https://skillnet.openkg.cn/skillfabric)
- [**SkillNet-DSH**](https://github.com/zjunlp/SkillNet-dsh) 是 DeepSeek Harness 的可选插件，支持在侧栏查找技能，在对话中使用。 [安装插件 →](https://github.com/zjunlp/SkillNet-dsh#quick-start)

<a name="community"></a>

## 路线图与参与贡献

- 在更多本地技能库上测试路由，让 SkillNet-Fabric 支持跨技能集选择技能。
- 加强技能评估和回归测试，整理更多精选技能集与路由 Wiki。
- 扩充 SkillNet-Gym 的评测和训练环境。

欢迎附上最小复现示例[报告问题](https://github.com/zjunlp/SkillNet/issues)、分享工作流，或提交聚焦单一改动的 Pull Request。本地开发与测试方法见[开发指南](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#contributing)。

<a name="citation"></a>

## 引用

如果你的研究或智能体系统使用了 SkillNet，欢迎引用这篇论文。

```bibtex
@article{liang2026skillnet,
  title={{SkillNet}: Create, Evaluate, and Connect {AI} Skills},
  author={Liang, Yuan and Zhong, Ruobin and Xu, Haoming and Jiang, Chen and Zhong, Yi and Fang, Runnan and Gu, Jia-Chen and Deng, Shumin and Yao, Yunzhi and Wang, Mengru and others},
  journal={arXiv preprint arXiv:2603.04448},
  year={2026}
}
```

---

SkillNet 采用 [MIT 许可](https://github.com/zjunlp/SkillNet/blob/main/LICENSE)。外部技能沿用各自的许可。 &nbsp;&nbsp; [返回顶部 ↑](#top)
