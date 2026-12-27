# Model provenance

## What is known

| Item | Fact | Source |
| --- | --- | --- |
| File | `id_weights.pkl`, now in the [ModelStrata backend](https://github.com/ro-rok/ModelStrata/tree/main/automl-ai-backend/app/addons/aniexplorer), 9,624,117 bytes, 17,560 × 128 float32 unit vectors | Verified by loading it |
| Committed | 2024-08-18, updated 2024-08-19 ("new trained model weights") by orangeappleak | Git history |
| Training notebook | `anime-recommendation-system.ipynb`, added to this repository on 2024-08-21 | Git history |
| Notebook data | Kaggle "anime-recommendation-database-2020", users with ≥ 400 ratings, ratings min-max scaled | Notebook source |
| Notebook model | User and anime embeddings of size 128, binary cross-entropy, Adam, 30 epochs configured, 10,000-row test split, genre option off | Notebook source |

## What is not known

- Whether these exact weights came from this notebook. The cell that would export `id_weights.pkl` is not in it.
- Who ran the training, and on which data snapshot.
- Any accuracy, ranking or user-satisfaction measure for these weights.
- The licence of the weights or of the training data. The repository has no licence file.

Nothing here was retrained or independently evaluated. The tests show the ranking code is correct, not that its recommendations are good.

`id_weights.pkl` is a Python pickle. Loading one can run code, so only the committed file with the expected hash is ever loaded; nothing uploaded by a user is deserialised.
