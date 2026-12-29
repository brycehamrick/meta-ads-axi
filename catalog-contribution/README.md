# Contributing `meta-ads-axi` to the AXI catalog

This directory prepares the community catalog entry for <https://axi.md/>.
**Do not open the PR yet** — wait until:

- [ ] `meta-ads-axi` is published on npm and works via `npx -y meta-ads-axi@latest --version`
- [ ] Public GitHub repo is live at <https://github.com/brycehamrick/meta-ads-axi>
- [ ] Skill installs via `npx -y skills@latest add brycehamrick/meta-ads-axi --skill meta-ads-axi -g`
- [ ] Follow the latest requirements in <https://github.com/kunchenguid/axi/blob/main/CONTRIBUTING.md>

## Entry to add

Append [`catalog-entry.yaml`](catalog-entry.yaml) to the END of the
`community:` list in `kunchenguid/axi`'s `catalog.yaml`, then regenerate
docs with `pnpm run docs:gen` (Node 24 + pnpm) and commit only:

- `catalog.yaml`
- `README.md`
- `docs/index.html`

Do NOT hand-edit generated table sections or release-please files.
