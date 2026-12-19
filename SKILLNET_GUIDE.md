<a name="top"></a>

<p align="center">
  <a href="README.md">← SkillNet README</a> &nbsp;&nbsp; <a href="SKILLNET_GUIDE_zh.md">简体中文</a>
</p>

<a name="guide"></a>

## SkillNet developer guide

Install `skillnet-ai` with Python 3.10 or newer. For model-backed operations, [configure the services](#configure) first.

1. [Download and validate a skill](#install)
2. [Open your own skill library](#browse)
3. [Compare two routing decisions](#examples)
4. [Create and evaluate skills in Python](#create)
5. [Build an index and route a task in Python](#route)
6. [Setup commands and environment variables](#configure)
7. [Search parameters and semantic queries](#rest)
8. [Set up the community MCP server](#mcp)
9. [Benchmark results](#results)
10. [Run the benchmark scripts](#runs)
11. [Examples and notebooks](#notebooks)

<a name="install"></a>

## Download and validate a skill

Replace `<url>` with the GitHub URL of the skill folder you reviewed and `<skill-name>` with the name of the downloaded folder.

```bash
skillnet download <url> -d ./my_skills
skillnet validate ./my_skills/<skill-name>
```

<a name="python-search"></a>

### Search with Python

Search with the Python SDK to get skill names, repositories and URLs.

```python
from skillnet_ai import SkillNetClient

client = SkillNetClient()
for skill in client.search(q="code review", limit=3):
    print(skill.skill_name, skill.repo_name, skill.skill_url)
```

Use `vector` for natural-language queries. The search service computes the embeddings.

```bash
skillnet search "find missing tests in a pull request" --mode vector --limit 3
```

[Watch the catalog demo](https://github.com/zjunlp/SkillNet/blob/main/assets/media/web-platform-demo.mp4)

[Back to contents ↑](#guide)

<a name="browse"></a>

## Open your own skill library

The browser ships with `skillnet-ai[ui]`. You can browse existing files and graphs without Node.js or model keys.

```bash
skillnet ui --skills-dir ./my_skills
```

Connect a folder to read the current `SKILL.md` files and inspect saved relationships, or import a `graph.json` produced by `skillnet analyze`. After editing a skill, rebuild the index to refresh the snapshot used for routing.

In the [source build](skillnet-ai/src/skillnet_ai/web/ui/README.md#develop-and-build), use **Discover** to find public skills or **Create** to draft and validate a skill. Check the source and file list before installing. Replacing an existing skill keeps a backup of its folder. The default public catalog requires HTTP consent. Use public search terms only, or set `SKILLNET_API_URL` to a trusted HTTPS endpoint.

**Settings** shows which providers are configured. Generation and evaluation need a chat model. Analysis also needs embeddings and the `graph` extra. Once you confirm a model action, the workbench sends the prompt or skill content to your configured providers. Usage charges may apply.

On GitHub, use **Download raw file** to save a graph before importing it.

[Back to contents ↑](#guide)

<a name="examples"></a>

## Compare two routing decisions

Starting with a PDF requires extraction and validation. Starting with a verified CSV lets the agent skip those steps. [Open the four-skill sample graph](assets/skillnet-readme/transactions.json) to inspect the dependencies without making model calls.

From the repository root, install the graph dependencies and one Explorer backend. This example uses Claude. Configure the [analysis model, embeddings and Explorer](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#analysis-and-routing-endpoints) before running the scripts. These calls can incur charges.

```bash
pip install "skillnet-ai[graph,claude]"
python examples/analyze_example.py
python examples/route_example.py --backend claude
```

The first script writes four example skills to `demo_analysis_skills` and builds `demo_skillnet_index`. The second prints selected skills and reasons for each query. It does not execute the skills.

[analyze_example.py](https://github.com/zjunlp/SkillNet/blob/main/examples/analyze_example.py) &nbsp;&nbsp; [route_example.py](https://github.com/zjunlp/SkillNet/blob/main/examples/route_example.py)

[Back to contents ↑](#guide)

<a name="create"></a>

## Create and evaluate skills in Python

Inspect the source and license before using a downloaded skill. Public downloads need no model key. Creation and evaluation use a configured model.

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

Create from one prompt, repository, document, or execution trace at a time. Each dimension in the report has a level (`Good`, `Average` or `Poor`) and an explanation.

To check the directory structure locally, run `skillnet validate ./my_skills/skillnet`. Add `--evaluate` to `skillnet create` for a model review after generation.

[Back to contents ↑](#guide)

<a name="route"></a>

## Build an index and route a task in Python

Place each `SKILL.md` in its own folder directly under `my_skills`. Follow the [configuration instructions](#configure). Use the same embedding model and endpoint for analysis and routing.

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

The default index lives in `./my_skills/.skillnet`. Run analysis again after editing a skill. Open the saved result with `skillnet ui --skills-dir ./my_skills` to inspect the graph.

[Back to contents ↑](#guide)

<a name="configure"></a>

## Setup commands and environment variables

Choose one backend. For example, to use Codex, install the corresponding extra, select Codex in the interactive setup and check your environment.

```bash
pip install "skillnet-ai[graph,codex]"
skillnet configure --interactive
skillnet doctor --json
```

Settings are read in priority order, from explicit arguments to environment variables, saved settings and defaults. Load any `.env` file before starting the client.

| Variable | Purpose | Default |
| :-- | :-- | :-- |
| `API_KEY` | `create`, `evaluate`, `analyze` | unset |
| `BASE_URL` | Chat Completions endpoint for create, evaluate and analyze | `https://api.openai.com/v1` |
| `SKILLNET_MODEL` | Model for create, evaluate, and analyze | `gpt-4o` |
| `GITHUB_TOKEN` | Private repos or higher GitHub rate limits | unset |
| `GITHUB_MIRROR` | Public download fallback; disabled with GitHub authentication | unset |
| `SKILLNET_API_URL` | Hosted search service URL | `http://api-skillnet.openkg.cn` |
| `EMBEDDING_API_KEY` | `analyze` and `route` | unset |
| `EMBEDDING_BASE_URL` | `analyze` and `route` | unset |
| `EMBEDDING_MODEL` | `analyze` and `route` | unset |
| `SKILLNET_EXPLORER_BACKEND` | `route`: claude, codex or dsh | `claude` |
| `SKILLNET_EXPLORER_API_KEY` | `route` SDK credential | unset |
| `SKILLNET_EXPLORER_BASE_URL` | `route` SDK-compatible base URL | unset |
| `SKILLNET_EXPLORER_MODEL` | `route` SDK model | unset |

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

[Configuration guide](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#configuration) &nbsp;&nbsp; [Endpoint examples](https://github.com/zjunlp/SkillNet/blob/main/skillnet-ai/README.md#analysis-and-routing-endpoints)

[Back to contents ↑](#guide)

<a name="rest"></a>

## Search parameters and semantic queries

```bash
curl "http://api-skillnet.openkg.cn/v1/search?q=reading%20charts&mode=vector&threshold=0.8"
```

| Parameter | Values |
| --- | --- |
| `q` | Required. Enter keywords or a natural-language query. |
| `mode` | `keyword` (default, BM25) or `vector`. |
| `category`, `limit` | Optional category and results per page. The API returns 10 by default, up to 50. |
| `page`, `min_stars` | Keyword mode only. Page starts at 1. Stars refer to the source repository. |
| `sort_by` | Keyword mode only. Use `relevance` (default), `stars` or `recent`. |
| `threshold` | Vector mode only. Similarity threshold between 0 and 1, default 0.8. |

[Back to contents ↑](#guide)

<a name="mcp"></a>

## Set up the community MCP server

The server wraps the CLI. For a local installation, install Python, Node.js and `skillnet-ai`, then run the following commands.

```bash
git clone https://github.com/CycleChain/skillnet-mcp
cd skillnet-mcp
npm install
```

You can also use the Docker image.

```bash
docker pull fmdogancan/skillnet-mcp:latest
```

[Register the server with your agent](https://github.com/CycleChain/skillnet-mcp#ide--tool-configuration-guide)

[Back to contents ↑](#guide)

<a name="results"></a>

## Benchmark results

**Average reward by environment with DeepSeek V3.2 (selected results)**

| Environment | ReAct | + SkillNet |
| --- | ---: | ---: |
| ALFWorld (Unseen) | 69.40 | **83.57** |
| WebShop (WebShop tasks) | 31.55 | **46.18** |
| ScienceWorld (Unseen) | 64.67 | **81.31** |

[Back to contents ↑](#guide)

<a name="runs"></a>

## Run the benchmark scripts

Follow the [environment setup](https://github.com/zjunlp/SkillNet/blob/main/experiments/README.md) for each benchmark, then configure the model endpoint. These examples run the skill-enabled setting with o4-mini. The [results table](#results) reports scores from DeepSeek V3.2 and includes unseen tasks.

```bash
cd experiments
python alfworld_run.py --model o4-mini --split dev --max_workers 10 --exp_name alf_test --use_skill
python scienceworld_run.py --model o4-mini --split test --max_workers 5 --exp_name sci_test --use_skill
python webshop_run.py --model o4-mini --max_workers 3 --exp_name web_test --use_skill
```

[Back to contents ↑](#guide)

<a name="notebooks"></a>

## Examples and notebooks

The [SDK notebook](https://github.com/zjunlp/SkillNet/blob/main/examples/skillnet_usage_demo.ipynb) walks through the client. The [scientific workflow notebook](https://github.com/zjunlp/SkillNet/blob/main/examples/scientific_workflow_demo.ipynb) shows skill discovery and reuse in a scientific workflow. It follows a predefined plan and uses some simulated data.

[All examples](https://github.com/zjunlp/SkillNet/tree/main/examples) &nbsp;&nbsp; [Scientific workflow demo](https://github.com/zjunlp/SkillNet/blob/main/assets/media/scientific-discovery.gif)

[Back to contents ↑](#guide)
