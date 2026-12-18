# Centre de commande de nuit

Outil personnel pour gérer les tâches, les agents, les vérifications et les mesures pendant une nuit de travail sur le dépôt. Il n’utilise que Node.js (aucune dépendance).

Lancer depuis la racine du dépôt : `npm run overnight -- <commande>`.

Les données sont dans `.overnight/` (ignoré par Git). Pour un autre dossier, définir `OVERNIGHT_DIR`.

## Commandes

| Commande | Rôle |
|---|---|
| `status` | Résumé : file, agents bloqués, orchestrateur, échecs récurrents |
| `dash` | Tableau de bord d’un écran : file, agents, orchestrateur, CI, alertes |
| `queue add <titre>` / `list [état]` / `next <agent>` / `done <id> [note]` / `fail <id> <note>` / `orphans` | File d’exécution persistante |
| `agent beat <nom> [tâche]` / `finish <nom>` / `list` / `stalled [--stale-min N]` | Signes de vie et agents bloqués |
| `orchestrator beat [pid]` / `check [--max-min N]` | Vie de l’orchestrateur (passer son propre pid) |
| `check typecheck` / `check test [fichiers]` | Vérification, durée mesurée, signature des échecs |
| `ci <fichier.json \| ->` | Résume les exécutions GitHub Actions (sortie 1 si un échec) |
| `watch [--once]` | Alertes : agents bloqués, tâches orphelines, orchestrateur arrêté |
| `propose` | Propositions classées à partir des échecs récurrents et des vérifications lentes |
| `resume` | Fichier de reprise : tâches inachevées et prochaine étape |
| `run start` / `run end` / `run status` | Ouvrir et fermer la fenêtre couverte par le rapport |
| `report` | Rapport du matin : commits, file, échecs, alertes, propositions |
| `perf` / `perf size [--build]` / `perf load <url>` | Durées, taille du paquet, temps de chargement |
| `diag` | Diagnostic de l’environnement |
| `selftest` | Lance les tests de l’outil |
| `memory set\|get\|list\|forget` | Notes persistantes pour les sessions suivantes |

## Serveur MCP

`mcp.mjs` expose ces commandes comme outils MCP (`overnight_status`, `overnight_queue_add`, `overnight_check`, etc.). Le fichier `.mcp.json` à la racine l’enregistre pour les sessions Claude Code du dépôt.

## Fichiers d’état

- `queue.json` : la file.
- `agents.json`, `orchestrator.json` : les signes de vie.
- `metrics.json` : signatures d’échecs, durées, historique des vérifications, notes.
- `alerts.log`, `escalations.md`, `RESUME.md`, `morning-report.md`, `proposals.md` : sorties lisibles.
- `perf.json`, `ci.json`, `run.json` : mesures et fenêtre de la session.

Les fichiers `.log` de plus de 1 Mo sont tournés automatiquement (trois copies gardées).

## Tests

`npm run overnight -- selftest` lance les tests de `test/` avec `node --test`. Ils n’appellent pas le réseau.
