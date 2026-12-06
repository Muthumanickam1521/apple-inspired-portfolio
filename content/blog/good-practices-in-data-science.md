---
title: Good Practices in Data Science & ML
date: 2026-12-06
summary: A practical, all-in-one handbook of workspace setup, project structure, reproducibility habits, daily commands, and shortcuts for beginners. Standardizing these fundamentals upfront saves hours of environment debugging and rework—so you spend your time modeling, not troubleshooting.
---

This guide compiles essential day-one habits, environment setup steps, troubleshooting fixes, commands, shortcuts, and tools for beginners starting out in data science and machine learning. Adopting a clean workflow early eliminates repetitive setup friction and "works on my machine" bugs—dramatically increasing your daily productivity and keeping projects easy to collaborate on.

---

## 1. Workspace Setup

Setting up an isolated, reproducible local environment takes 10 minutes and prevents months of package conflicts.

### Code Editor & Plugins
- **Choose an editor:** [VS Code](https://code.visualstudio.com/), [PyCharm](https://www.jetbrains.com/pycharm/download/), [Positron](https://positron.posit.co/download.html) (built specifically for data science), or [JupyterLab](https://jupyter.org/install).
- **Install three essential extensions:** **Python**, **Jupyter Notebooks**, and **Ruff** (for instant linting and auto-formatting).

### Python & Virtual Environments with `uv`
Use [`uv`](https://docs.astral.sh/uv/getting-started/installation/#standalone-installer) to manage Python versions, isolated environments, and packages at a fraction of standard `pip` install times:

```bash
# 1. Create an isolated project environment
uv venv --python 3.13

# 2. Install core data science libraries + notebook kernel support
uv pip install numpy pandas matplotlib scikit-learn ipykernel
```

Point your IDE's **Python Interpreter** setting to the newly created `.venv` folder, then verify your setup in a `test.py` file or notebook cell:

```python
import pandas as pd
print("Workspace ready! Pandas version:", pd.__version__)
```

### Git & Remote Servers
1. **Install [Git](https://git-scm.com/downloads)** and configure your identity:
   ```bash
   git config --global user.name "Your Name"
   git config --global user.email "your.email@example.com"
   ```
2. **Authenticate cleanly:** Use an **SSH key** or a **Personal Access Token (PAT)** with repository read/write scopes when cloning or pushing to GitHub or GitLab over HTTPS.
3. **Remote compute:** Connect to GPU or Linux servers directly via your IDE's SSH extension ([VS Code Remote - SSH](https://code.visualstudio.com/docs/remote/ssh) or [PyCharm Remote Development](https://www.jetbrains.com/help/pycharm/remote-development-a.html)), or use a standalone SSH client like [MobaXterm](https://mobaxterm.mobatek.net/) or [PuTTY](https://www.putty.org/).

---

## 2. Core Good Practices & Project Hygiene

### Environment Isolation
- **One Project = One Virtual Environment:** Always create a fresh `.venv` per project so upgrading a library for one model never breaks another.
- **Lock dependencies:** Keep `requirements.txt` or `pyproject.toml` (`uv.lock`) updated so teammates and production servers can recreate your exact environment ([uv locking guide](https://docs.astral.sh/uv/concepts/projects/sync/)).

### Project Structure & Data Hygiene
Start every project with a predictable folder layout (or auto-generate one with [Cookiecutter Data Science](https://cookiecutter-data-science.drivendata.org/)):

```text
project_name/
├── data/          # Raw and processed datasets (never commit to Git)
├── features/      # Feature engineering outputs or transformation pipelines
├── models/        # Trained and serialized models, checkpoints, metrics
├── analysis/      # Insights, plots, figures, and summary reports
├── notebooks/     # Exploratory Jupyter notebooks
├── src/           # Reusable Python scripts and helper modules
├── .env           # Local secrets, API keys, DB credentials, local paths (never commit)
├── .gitignore     # Files and folders Git should ignore
└── README.md      # Project overview and setup steps
```

- **Never overwrite raw data:** Treat raw datasets as read-only; write cleaned or engineered tables to separate files.
- **Always use a `.env` file:** Store API keys, database credentials, and machine-specific paths in `.env`, add `.env` to `.gitignore`, commit a dummy `.env.example` template for teammates, and load variables with [`python-dotenv`](https://pypi.org/project/python-dotenv/).
- **Never hardcode personal file paths:** Avoid paths like `C:\Users\YourName\Desktop\data.csv` that break on Linux servers or teammates' laptops. Use Python's built-in [`pathlib.Path`](https://docs.python.org/3/library/pathlib.html):
  ```python
  from pathlib import Path
  DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "dataset.csv"
  ```

### Reproducibility (Analysis, Models & Packages)
- **Pin exact versions:** Lock Python (`--python 3.13`) and package versions (`uv pip freeze > requirements.txt`) so silent library updates never shift model metrics.
- **Fix global random seeds:** Set a constant seed (`SEED = 42`) across `random`, `numpy`, `scikit-learn` (`random_state=42`), and PyTorch so data splits, cross-validation folds, and training runs are repeatable.
- **Build deterministic pipelines:** Automate cleaning and feature transformations in scripts or [`scikit-learn` Pipelines](https://scikit-learn.org/stable/modules/compose.html)—never edit CSV or Excel files manually in place.
- **Log model artifacts & metadata:** Save trained models alongside their hyperparameters, input feature list, dataset version, and evaluation metrics (or track runs automatically with [MLflow](https://mlflow.org/)).

### Git & Notebook Discipline
- **Keep Git lightweight:** Add `.venv/`, `__pycache__/`, `.env`, and large datasets/weights (`*.csv`, `*.parquet`, `*.pkl`, `*.pt`) to `.gitignore` ([Python `.gitignore` template](https://github.com/github/gitignore/blob/main/Python.gitignore)).
- **Commit small & branch cleanly:** Work on feature branches (`feature/short-description`), write focused commit messages explaining *what* and *why*, and merge via Pull / Merge Requests.
- **Restart & Run All:** Before sharing any Jupyter notebook, click **Restart Kernel and Run All Cells** to confirm it executes cleanly top-to-bottom without hidden state.
- **Graduate repeated code to `src/`:** Once notebook functions stabilize, move them into modular `.py` files under `src/`, import them into notebooks, and let **Ruff** format them automatically.

---

## 3. Quick Fixes for Common Setup Snags

### SSL Certificate Errors Behind Corporate Firewalls
If company proxies block SSL verification during package downloads:
- **`uv` on Windows:** `uv pip install --system-certs "<package>"` *(or `--native-tls`)*
- **`uv` on Linux:** `uv pip install --system "<package>"`
- **Standard `pip`:** `pip install --trusted-host pypi.org --trusted-host pypi.python.org --trusted-host files.pythonhosted.org "<package>"`

### Notebook or IDE Not Finding Installed Packages (`ModuleNotFoundError`)
- Confirm your active IDE interpreter or notebook kernel points to your project's `.venv`, not global Python.
- Install `ipykernel` inside the environment (`uv pip install ipykernel`), reload the window, and select `.venv` in the kernel picker.

### Windows PowerShell Blocks `.venv` Activation
If `.venv\Scripts\activate` fails with `running scripts is disabled on this system`, allow local scripts once for your user account:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Git SSL or HTTPS Login Errors
- **Corporate SSL error in Git:** Use the native Windows certificate store:
  ```bash
  git config --global http.sslBackend schannel
  ```
- **HTTPS password rejected:** GitHub and GitLab require a **Personal Access Token** instead of your account password when pushing or cloning via HTTPS.

---

## 4. Everyday Commands Cheat Sheet

### File Navigation & System Monitoring
- `pwd` — Print current working directory.
- `ls` *(Linux / PowerShell)* or `dir` *(CMD)* — List directory contents (`ls -la` shows hidden files on Linux).
- `cd <folder>` — Change directory (`cd ..` moves up one level; `cd ~` jumps to home).
- `mkdir <folder>` / `cp <src> <dest>` / `mv <src> <dest>` — Create folders, copy (`cp -r` for directories), and move or rename files.
- `grep "text" <file>` *(Linux)* or `Select-String "text" <file>` *(PowerShell)* — Search text inside files.
- `top` / `htop` *(Linux)* — Monitor live CPU, RAM, and running processes.
- `nvidia-smi` — Check GPU utilization and VRAM on GPU servers.
- `df -h` *(Linux)* — Check available disk space.

### Daily `uv` & Git Commands
- `uv venv --python 3.13` — Create a virtual environment in `.venv`.
- `uv pip install <package>` / `uv pip install -r requirements.txt` — Install one package or a full lockfile.
- `uv pip freeze > requirements.txt` / `uv pip list` — Export or inspect installed packages.
- `git clone <repo_url>` / `git pull` — Clone a repository or pull the latest remote changes.
- `git checkout -b <branch_name>` — Create and switch to a feature branch.
- `git status` → `git add <file>` → `git commit -m "Clear message"` → `git push` — Inspect, stage, commit, and push changes.

---

## 5. Productivity Keyboard Shortcuts

Building muscle memory for a handful of shortcuts saves hundreds of context switches every week.

### Windows Essentials
| Action | Shortcut |
| :--- | :--- |
| Cut / Copy / Paste / Select All | `Ctrl + X` / `Ctrl + C` / `Ctrl + V` / `Ctrl + A` |
| Paste from Clipboard History | `Win + V` |
| Undo / Redo / Find | `Ctrl + Z` / `Ctrl + Y` / `Ctrl + F` |
| Screenshot Snip | `Win + Shift + S` |

### Terminal & Command Line
| Action | Shortcut |
| :--- | :--- |
| Previous / Next Command | `Up Arrow` / `Down Arrow` |
| Auto-complete Path | `Tab` |
| Cancel Running Command | `Ctrl + C` |
| Clear Terminal Screen | `Ctrl + L` *(or `clear`)* |
| Search Command History | `Ctrl + R` |
| Jump to Start / End of Line | `Home` (`Ctrl + A`) / `End` (`Ctrl + E`) |

### Code Editor (VS Code / Positron)
| Action | Shortcut |
| :--- | :--- |
| Open Command Palette | `Ctrl + Shift + P` |
| Quick Open File by Name | `Ctrl + P` |
| Toggle Integrated Terminal | `` Ctrl + ` `` |
| Comment / Uncomment Line | `Ctrl + /` |
| Duplicate Line Up / Down | `Shift + Alt + Up / Down` |
| Select Next Matching Word (Multi-Cursor) | `Ctrl + D` |

### Jupyter Notebooks
*(Press `Esc` for Command Mode, `Enter` for Edit Mode)*

| Action | Shortcut |
| :--- | :--- |
| Run Cell & Select Below | `Shift + Enter` |
| Run Cell in Place | `Ctrl + Enter` |
| Insert Cell Above / Below *(Command Mode)* | `A` / `B` |
| Delete Selected Cell *(Command Mode)* | `D, D` *(press `D` twice)* |
| Convert Cell to Markdown / Code *(Command Mode)* | `M` / `Y` |

---

## 6. Curated Tools & Learning Resources

### Essential Stack
- **Environment & Packaging:** [uv](https://docs.astral.sh/uv/), [Cookiecutter Data Science](https://cookiecutter-data-science.drivendata.org/), [Docker](https://www.docker.com/)
- **IDEs & SQL:** [VS Code](https://code.visualstudio.com/), [Positron](https://positron.posit.co/), [PyCharm](https://www.jetbrains.com/pycharm/), [JupyterLab](https://jupyter.org/), [DBeaver](https://dbeaver.io/)
- **Version Control & Quality:** [Git](https://git-scm.com/), [DVC](https://dvc.org/) (data/model versioning), [Ruff](https://docs.astral.sh/ruff/), [pytest](https://docs.pytest.org/)
- **Data & Fast Analytics:** [Pandas](https://pandas.pydata.org/), [NumPy](https://numpy.org/), [Polars](https://pola.rs/), [DuckDB](https://duckdb.org/)
- **ML & Experiment Tracking:** [Scikit-learn](https://scikit-learn.org/), [XGBoost](https://xgboost.readthedocs.io/), [LightGBM](https://lightgbm.readthedocs.io/), [PyTorch](https://pytorch.org/), [MLflow](https://mlflow.org/), [Optuna](https://optuna.org/)
- **Visualization & Demos:** [Matplotlib](https://matplotlib.org/), [Seaborn](https://seaborn.pydata.org/), [Plotly](https://plotly.com/python/), [Streamlit](https://streamlit.io/), [Gradio](https://www.gradio.app/)

### Reference Guides, Datasets & Cheat Sheets
- **Engineering Guides:** [Google's Rules of Machine Learning](https://developers.google.com/machine-learning/guides/rules-of-ml), [The Good Research Code Handbook](https://goodresearch.dev/), [Made With ML](https://madewithml.com/), [Real Python](https://realpython.com/)
- **Datasets & Models:** [Hugging Face](https://huggingface.co/), [Papers with Code](https://paperswithcode.com/), [Kaggle](https://www.kaggle.com/), [UCI ML Repository](https://archive.ics.uci.edu/)
- **Visual Cheat Sheets:** [Pandas Cheat Sheet (PDF)](https://pandas.pydata.org/Pandas_Cheat_Sheet.pdf), [Scikit-learn Estimator Map](https://scikit-learn.org/stable/machine_learning_map.html), [From Data to Viz](https://www.data-to-viz.com/), [Regex101](https://regex101.com/)
