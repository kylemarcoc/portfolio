---
name: react-web-ui-from-image
description: Analyze a screenshot or mockup and turn a requested UI region into a reusable React component. Use for image-based React implementation or component reuse.
---

# React UI from Image

- Inspect the supplied image and identify the requested region in context. Zoom or crop only when details are hard to read. Capture the visible structure, content, layout, and state in a short set of notes. Flag inferred behavior, responsive rules, and uncertain visual details so later work can verify them. If the image is unavailable, request it.
- Search the target app for matching components, tokens, and assets before writing code. Reuse a component if its public API fits, compose existing primitives where possible, and extract a new component when it gives callers a meaningful reuse boundary. Follow the app's conventions for component placement, styling, exports, and asset handling, and apply the [UI Craft guardrails](../../../docs/guardrails/foundations/ui-craft.md) for token reuse, layout resilience, and complete interactive states. Give consumers props for the content or behavior that actually needs to vary.
- Check the result through the app's normal entry point when available. Compare the rendered component with the image at the matching viewport and state, and check relevant layout or interaction assumptions. Report any checks that could not run.

## Handoff to other skills

Return the component import path, the props or variants needed to reproduce the reference, any required asset paths, and the visual notes and assumptions. Include the source image path or attachment description and, when verified, the route or preview and viewport. A page-building skill can consume the import and props. A visual review skill can use the reference, viewport, and notes to check fidelity. Use an existing handoff format if the calling workflow supplies one.
