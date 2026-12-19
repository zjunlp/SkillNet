<a name="top"></a>

<p align="center">
  <a href="README_zh.md">← 返回 SkillNet 主页</a> &nbsp;&nbsp; <a href="SKILLNET_GUIDE.md">English</a>
</p>

<a name="guide"></a>

## SkillNet 开发指南

使用 Python 3.10 或更高版本安装 `skillnet-ai`。调用模型前，请先[配置所需服务](#configure)。

1. [下载和验证技能](#install)
2. [加载自己的技能库](#browse)
3. [对比两次路由结果](#examples)
4. [用 Python 创建和评估技能](#create)
5. [用 Python 构建索引并选择技能](#route)
6. [配置命令和环境变量](#configure)
7. [检索参数与语义查询](#rest)
8. [配置社区版 MCP 服务器](#mcp)
9. [基准测试数据](#results)
10. [运行基准实验脚本](#runs)
11. [示例与笔记本](#notebooks)

<a name="install"></a>

## 下载和验证技能

将 `<url>` 换成已核对的 GitHub 技能目录网址，`<skill-name>` 换成实际下载的文件夹名。

```bash
skillnet download <url> -d ./my_skills
skillnet validate ./my_skills/<skill-name>
```

<a name="python-search"></a>

### 用 Python 搜索

使用 Python SDK 获取候选技能的名称、仓库和链接。

```python
from skillnet_ai import SkillNetClient

client = SkillNetClient()
for skill in client.search(q="code review", limit=3):
    print(skill.skill_name, skill.repo_name, skill.skill_url)
```

用自然语言描述需求时，可以切换到 `vector` 模式。向量由公共搜索服务计算。

```bash
skillnet search "find missing tests in a pull request" --mode vector --limit 3
```

[观看网页演示](https://github.com/zjunlp/SkillNet/blob/main/assets/media/web-platform-demo.mp4)

[返回目录 ↑](#guide)

<a name="browse"></a>

## 加载自己的技能库

浏览界面随 `skillnet-ai[ui]` 一起安装。浏览现有文件和图谱无需 Node.js 或模型密钥。

```bash
skillnet ui --skills-dir ./my_skills
```

连接本地目录后，可以阅读磁盘上的 `SKILL.md`，也可以查看已有的关系图，或导入 `skillnet analyze` 生成的 `graph.json`。修改技能后需重新分析，才能更新路由使用的索引。

[从源码构建工作台](skillnet-ai/src/skillnet_ai/web/ui/README.md#develop-and-build)后，可以在“发现”里检索公开技能，在“创建”里编写和校验草稿。安装前请核对来源和文件列表。替换同名技能时，工作台会保留旧目录的备份。默认公共检索需要允许 HTTP 连接，只适合公开关键词。也可以通过 `SKILLNET_API_URL` 配置可信的 HTTPS 目录。

“设置”会显示本机模型配置是否齐全。生成技能和评估质量需要对话模型，分析技能库还需要嵌入服务与 `graph` 扩展。确认后，工作台会将相应的提示词或技能内容发送给配置的服务，可能产生费用。

在 GitHub 打开图谱文件后，点击 **Download raw file** 保存到本地，再导入。

[返回目录 ↑](#guide)

<a name="examples"></a>

## 对比两次路由结果

从 PDF 开始，需要先提取数据并核查。若已有 CSV 和对应的核查通过报告，就可以跳过这两步。导入[四个技能的示例图谱](assets/skillnet-readme/transactions.json)即可查看依赖关系，无需调用模型。

在仓库根目录下安装建图依赖和一个 Explorer 路由后端。以下以 Claude 为例，运行前需配置[分析模型、嵌入服务和 Explorer](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#analysis-and-routing-endpoints)。调用这些服务可能产生费用。

```bash
pip install "skillnet-ai[graph,claude]"
python examples/analyze_example.py
python examples/route_example.py --backend claude
```

第一个脚本在 `demo_analysis_skills` 写入四份示例技能，构建 `demo_skillnet_index`。第二个脚本打印每个任务选中的技能和理由。它只选择技能，不会执行技能。

[analyze_example.py](https://github.com/zjunlp/SkillNet/blob/main/examples/analyze_example.py) &nbsp;&nbsp; [route_example.py](https://github.com/zjunlp/SkillNet/blob/main/examples/route_example.py)

[返回目录 ↑](#guide)

<a name="create"></a>

## 用 Python 创建和评估技能

使用下载的技能前，请检查源码和许可。下载公开技能无需模型密钥，创建和评估需要配置模型。

```python
from skillnet_ai import SkillNetClient

client = SkillNetClient()
folder = client.download(
    url="https://github.com/zjunlp/SkillNet/tree/main/skills/skillnet",
    target_dir="./my_skills",
)
print(folder)
```

```python
from skillnet_ai import SkillNetClient

client = SkillNetClient()
paths = client.create(
    prompt="Draft release notes from a list of merged pull requests.",
    output_dir="./my_skills",
)
for path in paths:
    report = client.evaluate(str(path))
    for dimension in ("safety", "completeness", "executability",
                      "maintainability", "cost_awareness"):
        rating = report[dimension]
        print(dimension, rating["level"], rating["reason"])
```

每次可从需求描述、仓库、文档或执行轨迹中选择一种来源。报告为每个维度给出等级（`Good`、`Average` 或 `Poor`）和理由。

运行 `skillnet validate ./my_skills/skillnet` 可在本地检查目录结构。为 `skillnet create` 加上 `--evaluate`，可在生成后请求模型评估。

[返回目录 ↑](#guide)

<a name="route"></a>

## 用 Python 构建索引并选择技能

在 `my_skills` 下为每个技能建一个子目录，分别存放 `SKILL.md`。按[配置说明](#configure)安装建图与路由依赖。分析和路由需要使用相同的嵌入模型与服务地址。

```python
from skillnet_ai import SkillNetClient

client = SkillNetClient()
index = client.analyze("./my_skills")
print(index.index_dir, index.skill_count, index.relation_counts)

result = client.route(
    "Review this patch and suggest tests for the affected functions.",
    index_dir=index.index_dir,
    k=5,
)
for skill in result.skills:
    print(skill.name, skill.path, skill.reason)
```

默认索引保存在 `./my_skills/.skillnet`。修改技能后需重新分析。用 `skillnet ui --skills-dir ./my_skills` 打开技能库，查看保存的关系图。

[返回目录 ↑](#guide)

<a name="configure"></a>

## 配置命令和环境变量

选择一个路由后端。例如使用 Codex 时，安装对应扩展，在交互配置中选中 Codex，然后检查环境。

```bash
pip install "skillnet-ai[graph,codex]"
skillnet configure --interactive
skillnet doctor --json
```

配置优先级从高到低依次是显式参数、环境变量、用户配置和默认值。如使用 `.env` 文件，请在启动客户端前自行加载。

| 变量 | 用途 | 默认值 |
| :-- | :-- | :-- |
| `API_KEY` | `create`、`evaluate`、`analyze` 使用的 API 密钥 | 未设置 |
| `BASE_URL` | 创建、评估和分析使用的 Chat Completions 服务地址 | `https://api.openai.com/v1` |
| `SKILLNET_MODEL` | 创建、评估和分析使用的模型 | `gpt-4o` |
| `GITHUB_TOKEN` | 访问私有仓库或提高 GitHub 请求限额 | 未设置 |
| `GITHUB_MIRROR` | 公开下载失败时使用的备用镜像，启用 GitHub 身份验证后禁用 | 未设置 |
| `SKILLNET_API_URL` | 托管搜索服务地址 | `http://api-skillnet.openkg.cn` |
| `EMBEDDING_API_KEY` | `analyze` 和 `route` 使用的嵌入服务密钥 | 未设置 |
| `EMBEDDING_BASE_URL` | `analyze` 和 `route` 使用的嵌入服务地址 | 未设置 |
| `EMBEDDING_MODEL` | `analyze` 和 `route` 使用的嵌入模型 | 未设置 |
| `SKILLNET_EXPLORER_BACKEND` | `route` 使用的后端，可选 `claude`、`codex` 或 `dsh` | `claude` |
| `SKILLNET_EXPLORER_API_KEY` | `route` 使用的 SDK 凭据 | 未设置 |
| `SKILLNET_EXPLORER_BASE_URL` | 与 `route` 所用 SDK 兼容的服务地址 | 未设置 |
| `SKILLNET_EXPLORER_MODEL` | `route` 调用 SDK 时使用的模型 | 未设置 |

**Linux / macOS**

```bash
export API_KEY="your-api-key"
export BASE_URL="https://api.openai.com/v1"
export SKILLNET_MODEL="gpt-4o"
```

**Windows PowerShell**

```powershell
$env:API_KEY = "your-api-key"
$env:BASE_URL = "https://api.openai.com/v1"
$env:SKILLNET_MODEL = "gpt-4o"
```

[配置指南](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#configuration) &nbsp;&nbsp; [服务地址示例](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#analysis-and-routing-endpoints)

[返回目录 ↑](#guide)

<a name="rest"></a>

## 检索参数与语义查询

```bash
curl "http://api-skillnet.openkg.cn/v1/search?q=reading%20charts&mode=vector&threshold=0.8"
```

| 参数 | 说明 |
| --- | --- |
| `q` | 必填，关键词或自然语言查询。 |
| `mode` | `keyword`（默认，BM25）或 `vector`。 |
| `category`, `limit` | 类别筛选和每页数量。接口默认每页 10 条，最多 50 条。 |
| `page`, `min_stars` | 仅关键词模式。页码从 1 开始，星数指来源仓库的星数。 |
| `sort_by` | 仅关键词模式。可选 `relevance`（默认）、`stars`、`recent`。 |
| `threshold` | 仅向量模式。相似度阈值取值为 0 到 1，默认 0.8。 |

[返回目录 ↑](#guide)

<a name="mcp"></a>

## 配置社区版 MCP 服务器

该服务器封装了 SkillNet CLI。本地安装时，先安装 Python、Node.js 和 `skillnet-ai`，再运行以下命令。

```bash
git clone https://github.com/CycleChain/skillnet-mcp
cd skillnet-mcp
npm install
```

也可以使用 Docker 镜像。

```bash
docker pull fmdogancan/skillnet-mcp:latest
```

[向智能体注册服务器](https://github.com/CycleChain/skillnet-mcp#ide--tool-configuration-guide)

[返回目录 ↑](#guide)

<a name="results"></a>

## 基准测试数据

**DeepSeek V3.2 在各环境的平均奖励（节选）**

| 环境 | ReAct | + SkillNet |
| --- | ---: | ---: |
| ALFWorld (未见任务) | 69.40 | **83.57** |
| WebShop (购物任务) | 31.55 | **46.18** |
| ScienceWorld (未见任务) | 64.67 | **81.31** |

[返回目录 ↑](#guide)

<a name="runs"></a>

## 运行基准实验脚本

按各基准的[环境说明](https://github.com/zjunlp/SkillNet/blob/main/experiments/README.md)准备数据和依赖，并配置模型服务。下面用 o4-mini 演示如何启用技能。[上表](#results)展示的是 DeepSeek V3.2 的结果，其中包含未见任务。

```bash
cd experiments
python alfworld_run.py --model o4-mini --split dev --max_workers 10 --exp_name alf_test --use_skill
python scienceworld_run.py --model o4-mini --split test --max_workers 5 --exp_name sci_test --use_skill
python webshop_run.py --model o4-mini --max_workers 3 --exp_name web_test --use_skill
```

[返回目录 ↑](#guide)

<a name="notebooks"></a>

## 示例与笔记本

通过 [SDK 笔记本](https://github.com/zjunlp/SkillNet/blob/main/examples/skillnet_usage_demo.ipynb) 了解客户端用法。[科研工作流笔记本](https://github.com/zjunlp/SkillNet/blob/main/examples/scientific_workflow_demo.ipynb)使用预设计划和部分模拟数据，演示如何查找和复用技能。

[全部示例](https://github.com/zjunlp/SkillNet/tree/main/examples) &nbsp;&nbsp; [科研工作流演示](https://github.com/zjunlp/SkillNet/blob/main/assets/media/scientific-discovery.gif)

[返回目录 ↑](#guide)
