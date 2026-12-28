# Homepage portrait

The finished layers are in [public/hero](../public/hero). They are ready to use. The face comes from Tanmay’s existing photo. The hat, glasses and hand are separate transparent images. The homepage adds the moving characters, greeting and handwritten name.

## Scroll from the portrait to the bio

The portrait, intro and fog share one CSS grid cell. The spacer after the bio in [home-intro.module.css](../components/home-intro.module.css) supplies `342svh` of pinned scrolling. The `#intro` anchor uses the same distance to land on the clear bio. Short viewports (under 530px tall) and reduced-motion visitors get normal document flow.

The [scroll timeline](../components/shell.tsx) gives “That’s me” a pause before starting the fog. [hero-fog.ts](../components/animations/hero-fog.ts) moves textured clouds in from both sides, keeps the viewport opaque from 47% to 53% of the fog animation, then scatters them outward. Keep the scene change inside that interval. Only the linked pills pop as the text comes into view. The final 6% of the pin leaves the bio clear before ordinary scrolling resumes.

To check the handoff, run the `hero` case in [preloader-browser.mjs](../scripts/preloader-browser.mjs) against a running app with `PRELOADER_BROWSERS=chromium` and `PRELOADER_CASE=hero`. It checks both edges of the incoming fog, every pixel at the scene change, and the first line’s position as the fog clears on desktop and phone.

## Make a replacement portrait

Use a clear photo taken at eye level, with soft front lighting, both ears visible, and a little room above the hair. Look straight toward the camera. A phone on its 2× setting from a few steps back works well. Give an image editor the original photo and this prompt.

> Edit the attached photo of me. Keep my identity, skin texture, hairstyle, expression, and facial proportions. Make a front-facing, level, head-only cutout in a high-contrast black and warm-white stippled ink print style. Use fine, irregular dots in the shadows, clear highlights and sharp eyes. Include all the hair and ears. Dissolve the short neck into progressively sparser dots and then full transparency. Remove the microphone, hands, clothing and background. No glasses, hat, text, outline, frame, glow or drop shadow. Export one transparent 5:7 portrait with a real alpha channel. Keep the eyes level at 45% of the image height, with the pupils at about 40% and 71% of the width.

1. Open [the current cutout](../public/hero/portrait.webp) in an image editor. Place the new portrait over it at 50% opacity. Match the pupils, hairline and jaw, then restore full opacity and hide the old layer. The fitted canvas is 800 × 1120 pixels.
2. Export a transparent WebP. Replace `public/hero/portrait.webp` for the bundled default, or use the **Home images → Hero portrait** override with a transparent Cloudinary URL. Avoid a background fill or automatic crop. The homepage override takes precedence over the bundled file.
3. Check the lenses at rest, click the hat three times, then scroll down and back up. If the fit needs adjusting, change `.glasses` and `.hat` in [home-hero.module.css](../components/home-hero.module.css). Keep their motions separate from the image crop.

## Optional accessory prompts

Generate one item per image. Export tightly cropped transparent WebP files, with no person, background or cast shadow. Use the existing layer as a placement reference.

| File | Prompt |
| --- | --- |
| `beanie.webp` · 864 × 555 | Front view of a charcoal rib-knit beanie, rounded crown, detailed wool fibers, folded cuff with a shallow arch above the forehead, small cream woven label embroidered with a scarlet `</>` mark. Soft studio lighting from upper left. |
| `glasses.webp` · 1200 × 372 | Straight-on, level pair of thick glossy charcoal acetate glasses with silver rivets, softly rounded rectangular lenses, translucent ruby gradient tint fading to clear along the bottom and delicate studio reflections. Keep the lens centers transparent enough to see eyes through them. |
| `wave.webp` · 184 × 244 | A single sculpted translucent red glass hand in a friendly wave, palm toward camera, thumb on viewer’s left, five gently spread fingers, rounded wrist, soft cream reflections along the edges. |
