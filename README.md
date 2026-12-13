<div align="center">

# 🎄 Grand Luxury Tree

**Wave your hand and transform a Christmas tree made of thousands of particles into a nebula.**

[**▶ Live Demo**](https://timo8848.github.io/gesture-Christmas_tree-3d_with_photo/)

![Live Demo](https://img.shields.io/badge/demo-live-d4af37?style=flat-square)
![Three.js](https://img.shields.io/badge/three.js-r160-000000?style=flat-square&logo=three.js&logoColor=white)
![MediaPipe](https://img.shields.io/badge/MediaPipe-hand%20tracking-00897b?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)

<img src="assets/og-image.png" alt="Grand Luxury Tree" width="820">

A festive 3D particle Christmas tree with webcam gesture controls and photo support. It is a pure front-end project with no framework or build step.

## Features

- 1,500 ornaments, 2,000 gold particles, and 1,000 snowflakes
- MediaPipe hand gesture recognition
- Your own photos arranged around the tree in gold frames
- One-click PNG export
- Midnight-blue and champagne-gold visual theme
- Automatic quality settings for different devices

## Controls

### Gestures

| Gesture       | Action                                                   |
| ------------- | -------------------------------------------------------- |
| Closed fist   | Gather particles into the tree                           |
| Open palm     | Scatter particles into a nebula; move the palm to rotate |
| Pinch fingers | Bring a random photo closer                              |

### Mouse and keyboard

| Control                     | Action                                |
| --------------------------- | ------------------------------------- |
| Left-drag                   | Rotate the view                       |
| Mouse wheel                 | Zoom                                  |
| <kbd>H</kbd>                | Hide the interface                    |
| <kbd>T</kbd> / <kbd>S</kbd> | Switch between tree and scatter modes |
| <kbd>D</kbd>                | Show gesture debug values             |
| <kbd>Esc</kbd>              | Close onboarding                      |

Camera access is optional. If the camera or gesture model is unavailable, mouse and keyboard controls remain usable.

## Add Your Own Photos

1. Click **Select Files** to choose images, or **Select Folder** to choose a folder.
2. Place images in `images/` and create `images/manifest.json`:

```json
["photo-01.jpg", "photo-02.jpg", "photo-03.png"]
```

You can copy `images/manifest.example.json` and edit it. The `images/` directory is ignored by Git so private photos are not committed.

## Run Locally

Do not open `index.html` directly with `file://`. ES Modules and webcam access require a local web server.

```bash
git clone https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo.git
cd gesture-Christmas_tree-3d_with_photo
python3 -m http.server 8000
```

Open `http://localhost:8000`.

With VS Code, you can also install **Live Server**, right-click `index.html`, and select **Open with Live Server**.

## URL Parameters

| Parameter                    | Effect                                       |
| ---------------------------- | -------------------------------------------- |
| `?demo=1`                    | Run an automated demo and hide the interface |
| `?quality=high\|medium\|low` | Force a quality tier                         |

## Technologies

- [Three.js](https://threejs.org/) 0.160 — rendering and particles
- [MediaPipe Tasks Vision](https://developers.google.com/mediapipe) 0.10 — hand tracking
- Vanilla JavaScript and ES Modules

## Project Structure

```text
index.html          Entry page
css/style.css       Styles
js/
  main.js           Startup and render loop
  config.js         Colors, particle counts, and thresholds
  scene.js          Renderer, camera, lighting, and controls
  tree.js           Tree ornaments, star, and gold dust
  particle.js       Particle motion
  photos.js         Photo loading and layout
  snow.js           Snow particles
  gestures.js       MediaPipe gesture recognition
  capture.js        PNG export
  demo.js           Demo mode
  ui.js             Interface and shortcuts
  utils.js          Utility functions and generated textures
images/             Optional local photos
```

## License

MIT — see [LICENSE](LICENSE).

**Merry Christmas! 🎅**

If you find this project interesting, feel free to give it a Star ⭐, or Fork it and change it to your favorite color!
