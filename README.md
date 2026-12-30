# Japanese Ink for Claude Code

A new chat starts on a blank sheet of paper. As the conversation fills its context, an ink painting grows behind it.

![The same sheet at four stages, from first hills to a finished, sealed painting](docs/stages.jpg)

- **Each reply** adds brushstrokes: far hills, birds, the red sun, near hills, a pagoda, a pine, then reeds.
- **A red seal** is stamped on last, when the context is nearly full and close to being compacted.
- **After compacting**, most of the ink lifts off and the painting starts growing again.

It also sets paper colors for light and dark mode and serif type.

It is made for the Claude desktop app. It includes a phone layout too, but a phone shows it only if its Claude app connects to the chat as a surface add-ons can draw on, and not every version does. Terminals and editors show no change.

## Install

At the prompt of a terminal session:

```
/plugin install japanese-ink --marketplace Habil-0105/claude-japanese-ink
```

From a shell:

```bash
claude plugin install japanese-ink --marketplace Habil-0105/claude-japanese-ink
```

Confirm adding the marketplace, then pick a scope. Turn the look off or on with `/japanese-ink`.

## Not showing?

Run `/japanese-ink status` in the chat. It says whether the look is on, which apps are attached, and how many strokes are painted. If your app is not listed, it cannot draw the look in that chat.
