# Reusable Middle-earth Environments (`assets/environments/`)

Archive recurring locations here **the first time an episode visits them** so every future Short set in the same place keeps consistent architecture, atmosphere, and composition.

## Convention
- Folder per location: `assets/environments/<location-id>/` (e.g. `barad-dur/`, `minas-morgul/`, `mount-doom/`, `minas-tirith/`, `angband/`).
- Save:
  - `establishing_neutral.png` (flat neutral-lit wide establishing plate, reusable under any biome/grade) and/or `establishing_gouache.png` (styled establishing frame).
- Register every location in `assets/characters/INDEX.json` under `"environments"` with:
  - `id`, `name`, `lore_traits`, `prompt_anchor`, `default_seed`, and `assets[]`.
