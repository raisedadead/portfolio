# Story art

This guide tells you how to draw or change a picture of the comic, so that it looks like the pictures that are there now.

## Rules

- The hero is a dad of about forty with a soft body and a small round belly. Do not draw muscles.
- His daughter is a cartoon toddler in a pale pink superhero onesie and an orange cape. Pink is her colour only. Do not use a photo or a name.
- His badge has two slashes. Her badge has one slash.
- Draw each other person only once on the site. Readers live all over the world, so give each one an own age, body, face, clothes, and mood.
- Put words, numbers, and screen contents on the page with HTML or SVG. Do not draw them.
- Build a thing that shows data, such as a sign with a number, as SVG on the page. Leave it out of the picture.
- Show the operator one finished picture before you draw a set.

## Storage

Full-size sources are in `~/Pictures/portfolio/story-art/`:

- `hero.png` and `daughter.png` are the model sheets. Each sheet shows one character in four poses and is the rule for the body and the costume.
- `panels/` has the finished pictures at full size. Add each new picture here.
- `crisp.mjs` scales a picture and keeps the ink lines sharp.
- `og.mjs` makes the four share images in `public/images/og/` from the site at the address that you give. Run it from the repo.

The site uses the exports in `public/images/story/` and `public/images/hero/`. `src/data/art-sizes.ts` has the size of each story picture.

## Choose the method

The order of the reference pictures decides the result. The first picture has the most effect.

| Task                                                         | First reference            | Second reference                           |
| ------------------------------------------------------------ | -------------------------- | ------------------------------------------ |
| Change a panel where we see him from the side or from behind | The finished panel         | The model sheet                            |
| Change a panel where we see him from the front               | The model sheet            | The finished panel                         |
| Draw a new scene                                             | The model sheet            | A finished panel with a similar view       |
| Add his daughter                                             | As above                   | As above, then `daughter.png` as the third |
| Correct a small fault                                        | The picture with the fault | None                                       |

- For a view from the front, do not put the old panel first. The muscles come back.
- Do not draw from words only. The style is right, but the props and the body change.
- To correct a fault, say “Edit the attached picture. Keep everything exactly as it is” and name the one change.

## Prompt

Write the parts in this order: format, role of each reference, scene, style block, cut-out block. Keep the last two blocks word for word.

```text
[3:2 landscape | 2:1 landscape | Portrait 2:3] cut-out.

The FIRST picture is the model sheet of the hero and the rule for his face,
hair, body and clothes: the same slim, unmuscled arms, the same low, soft
shoulders, the same soft chest and small round belly. The SECOND picture is a
finished panel of this comic and gives [the scene | only the framing and the
ink lines]. Take no muscles from it.

Scene: [who, where, what he does, from which side we see him, his face].
[Three to six objects.] The bottom edge is one flat straight line.

Style: classic American comic-book inking, the same hand as the reference
pictures. Bold black ink outlines with varied line weight, razor-sharp edges,
flat cel colours with one hard shadow tone, few Ben-Day halftone dots. Not
manga, not 3D, not photoreal. Palette, strictly: deep teal #0B7A75, mint
#5EE9B5, pale aqua #96F7E4, warm orange #FF9A3D, pale peach #FFD6A7, ivory
#FFFCF7, very dark slate ink #0F172B, and warm brown skin.

Fully transparent background, no ground shadow, no glow. The only sign in the
picture is the pair of dark forward slashes on his chest badge: draw it
exactly as on the model sheet. No other text, letters, numbers, logos,
watermark, speech balloons, or border. Everything inside the frame with a
small margin. Use the largest size the tool offers.
```

With his daughter in the picture, replace the sentence about the sign: “The only signs in the picture are the ones on the chest badges, exactly as on the model sheets: TWO dark forward slashes on his badge, ONE dark forward slash on hers.” Add her colour to the style block: “The onesie is pale pink #FFC4D6 with a shadow of #F59DB8.” Without the sentence about the signs, the tool removes the slashes.

## Procedure

1. Choose the method. Look at the reference pictures before you use them.
1. Write the prompt in a text file.
1. Draw the picture with the Codex image tool: `codex exec --skip-git-repo-check -s workspace-write -C . -i <first>.png -i <second>.png -- "Use your built-in image generation tool to make ONE image, then copy the PNG into the current directory as <name>.png. Do not write code to draw it. <prompt>"`.
1. Put the new picture next to two finished panels on peach `#FFD6A7`, and compare.
1. Do the checks below. Correct a fault with an edit, or draw again.
1. Export with `crisp(input, width)` at two times the largest size on the page. Save as AVIF with a quality of about 52.
1. Update the size in `src/data/art-sizes.ts`, and look at the page at 375 px and 1280 px.
1. When you change `rooftop`, `rooftop-close` or `guest`, export the smaller copy too. The number at the end of its name is its width.
1. Save the full-size PNG in `panels/`.
1. If you changed the cover, `typing`, `morning`, or `rooftop`, make the share images again. Check that they have the comic font.

## Moving details

`src/components/comic/LiveArt.astro` shows a picture with small moving details. They play when a visitor sees the picture, and again when the pointer comes to its panel.

- Keep the details small, and let at most two things move in each panel. Only the city has more. The picture must stay correct when nothing moves.
- Every animation ends in under five seconds, in the pose of the picture. Reduced motion shows the still picture.
- To move a piece of the drawing, cut it out: describe it in `parts.json` and run `parts.mjs` from the repo. Both are in the source folder. The script writes the picture, the pieces, and `src/data/art-parts.json`. Then use `ArtPart.astro`.
- Cut a piece only where the background behind it is transparent, or where it covers its own gap.
- Draw a thing that the picture does not have, such as steam or a light, as SVG in the slot `ink`.
- The cover has its own script, `cover.mjs`, in the same folder. It writes the cover and the raised fist.
- If you export a picture again, run `parts.mjs` for it, or its pieces show twice.

## Checks

- The badge has the correct number of slashes.
- The belly has the same size as on the model sheet, and the arms have no muscles.
- Each hand has five fingers, and each arm and leg belongs to a body.
- The clasps of the cape are on the front only.
- The line weight, the face, and the hair agree with the finished panels.
- The background is transparent, with no specks and no shadow on the ground.
- The bottom edge is flat where the picture stands on a line.
