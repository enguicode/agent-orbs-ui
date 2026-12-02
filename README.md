# Agent Orbs UI

79 mobile-first futuristic UI prototypes for monitoring and chatting with several AI agents at once, each agent wearing a living [poly-orb](https://enguicode.github.io/poly-orb/) face. Companion to [agent-hub-ui](https://enguicode.github.io/agent-hub-ui/).

**Live gallery:** <https://enguicode.github.io/agent-orbs-ui/>

- **01–30** (batches 1–6): clickable `412×915` mocks with two screens, the home (`#home`) and the chat (`#chat`). Data in `shared.js`.
- **31–40** (batches 7–8): complete demo apps that fit any phone. You can write, queue, stop, attach, create tasks and use each design's own gesture; everything stays in your browser. Shared code and data in `kit/`. Also `#chat/<id>` and `?agents=0|1|30`.
- **41–60** (batches 9–12): twenty worlds on the same kit. Each item always shows its title and last reply, but the list scrolls; every task is a chat, the figure and its context fill the top of the chat, and each design draws its own usage gauges and model and effort picker. WebGL is optional.
- **61–65** (batch 13): five designs built from scratch, each with its own home, usage, picker and opening. With the 14 demo chats, every title and reply (long ones are cut) is on the home at once, without scrolling, and a strip inside each chat keeps the others close.
- **66–70** (batch 14): five evolutions of the zigzag list of the Orbes app, from the closest to the boldest. They keep its colours, type and bubbles. Shared code is in `kit/evolve.js` and `kit/evolve.css`.
- **71–75** (batch 15): five designs that grow from 67, where the chats that need you have the biggest figures. Shared code is in `kit/priority.js`.
- **76** (batch 16): a blend of 67 (figure sizes, usage), 72 (a ring of context round each figure) and 73 (comet, picker).
- **77** (batch 17): 76 with bigger chats and more room between them on the home, so 14 chats scroll.
- **78** (batch 18): 77 without signs of state or rings of context on the home.
- **79** (batch 19): 78 with every chat on its own card, in the colour of its figure.

All data is fictional. Fonts come from Google Fonts (OFL).
Touch tests for 31–79: `python3 tests/kit.py` (instructions inside).

No build step: open `index.html` or run `python3 -m http.server 8080`.

## License

[MIT](LICENSE)
