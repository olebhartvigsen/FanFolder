# Demo image credit

The Windows 11 taskbar comes from [this 7,828 × 5,219 PNG](https://learn.microsoft.com/en-us/windows/client-management/images/9598546-copilot-key-settings.png) in Microsoft's Windows client documentation. Screenshot © Microsoft and contributors, licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). The [documentation repository's license notice](https://github.com/meganbradley/windows-itpro-docs/blob/848dd7c44303403691539dee95a6fec774400164/README.md#legal-notices) covers the original image. Windows and Microsoft trademarks belong to Microsoft.

FanFolder cropped the taskbar and inserted space for its own pin. The FanFolder icon, hover, pointer and file menu are parts of the demo, not the Microsoft screenshot.

## Reproducing the crop

Take rows 4982 through 5218 from the original PNG. Join these three horizontal ranges from left to right, using an exclusive right edge: `[2290, 3588)`, `[5930, 6146)`, `[3588, 4474)`. The middle range is a blank stretch of the same bar. No part is enlarged or sharpened. Save the result as `windows-11-taskbar.png` (2,400 × 237).

The scene places `app.svg` over the blank pin. Both the video and the reduced-motion poster render at three device pixels per CSS pixel at the demo's maximum width. The homepage serves all media locally.
