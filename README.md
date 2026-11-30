# Agent Orbs UI

60 mobile-first futuristic UI prototypes for monitoring and chatting with several AI agents at once, each agent wearing a living [poly-orb](https://enguicode.github.io/poly-orb/) face. Companion to [agent-hub-ui](https://enguicode.github.io/agent-hub-ui/).

**Live gallery:** <https://enguicode.github.io/agent-orbs-ui/>

- **01–30** (batches 1–6): clickable `412×915` mocks with two screens, the home (`#home`) and the chat (`#chat`). Data in `shared.js`.
- **31–40** (batches 7–8): complete demo apps that fit any phone. You can write, queue, stop, attach, create tasks and use each design's own gesture; everything stays in your browser. Shared code and data in `kit/`. Also `#chat/<id>` and `?agents=0|1|30`.
- **41–60** (batches 9–12): twenty worlds on the same kit. Every title and last reply is always visible, every task is a chat, the figure and its context fill the top of the chat, and each design draws its own usage gauges and model and effort picker. WebGL is optional.

All data is fictional. Fonts come from Google Fonts (OFL).

Touch tests for 31–60: `python3 tests/kit.py` (instructions inside).

No build step: open `index.html` or run `python3 -m http.server 8080`.

## License

[MIT](LICENSE)
