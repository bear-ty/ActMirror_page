# ActMirror · Third-party notices

[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) applies to original ActMirror material only. The credits below identify third-party work used in research or supported by an adapter. Each provider's terms continue to apply to its materials. No pretrained model, model export, benchmark archive or simulator mesh library comes with the code.

## Hand estimation

- [FAH](https://github.com/noahcao/FAH) by Jinkun Cao. The research setup uses FAH-L. Its detector descends from [Ultralytics YOLOv8](https://github.com/ultralytics/ultralytics). Credit both when reporting detector results and include the [FAH weights license](licenses/FAH-WEIGHTS-LICENSE.txt). FAH's source and [model files](https://huggingface.co/noahcao/FAH) have separate terms. The weights are restricted to research and noncommercial use.
- We acknowledge Meta's [SAM 3D Body](https://github.com/facebookresearch/sam-3d-body) and [DINOv3](https://github.com/facebookresearch/dinov3) through FAH. Built with DINOv3. The SAM and DINOv3 terms accompany the FAH license. For inference, obtain the authorized [SAM configuration and MHR asset](https://huggingface.co/facebook/sam-3d-body-dinov3). See also [MHR](https://github.com/facebookresearch/MHR).
- [MANO](https://mano.is.tue.mpg.de/) by Romero, Tzionas and Black, *Embodied Hands*, ACM TOG 2017. Register independently and follow the [provider's license](https://mano.is.tue.mpg.de/license.html). The project does not supply MANO models, conversions, topology, fitted study trajectories or example human meshes. The tutorial glove is procedural.
- Optional adapters and comparisons include [WiLoR](https://github.com/rolpotamias/WiLoR), [WiLoR-mini](https://github.com/warmshao/WiLoR-mini) and [SAM 2](https://github.com/facebookresearch/sam2). Comparison methods in the paper do not all ship as adapters. Check each implementation and checkpoint separately.

## Recordings and annotations

- [HOT3D](https://facebookresearch.github.io/hot3d/), Banerjee et al., CVPR 2025. Provided by Meta Platforms Technologies, LLC. See the [dataset agreement](https://huggingface.co/datasets/bop-benchmark/hot3d/blob/main/hot3d_dataset_license_agreement.pdf) dated May 29, 2024. Rectified frames, crops, resized excerpts, overlays and comparisons use sequence data. HOT3D frames and adaptations of that material retain [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Hand annotations used in evaluation have separate [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) terms. The official object models have a modified BY-SA grant that prohibits sale and incorporation into products for sale. Consult the agreement. We do not distribute the official object models or annotation files.
- [H2O](https://taeinkwon.com/projects/h2o/), Kwon et al., ICCV 2021. The capsule examples pair selected frames with estimated and alternate views. H2O remains subject to its own terms.
- [ARCTIC](https://arctic.is.tue.mpg.de/), Fan et al., CVPR 2023. The press example in the paper uses an input crop and a reconstructed lid trajectory. See the [dataset license](https://arctic.is.tue.mpg.de/license.html).

## Scene tools and robot examples

We thank the Blender, FFmpeg, MuJoCo and [MuJoCo Menagerie](https://github.com/google-deepmind/mujoco_menagerie) contributors. The research demonstrations use the [Franka Emika Panda](https://github.com/google-deepmind/mujoco_menagerie/tree/main/franka_emika_panda) and [Wonik Allegro Hand](https://github.com/google-deepmind/mujoco_menagerie/tree/main/wonik_allegro). The robot demonstrations include programmed control and policies trained downstream. They are separate from the reconstruction interface.

See the [image credits](licenses/CREDITS.txt) and the model notices provided with the [Panda](licenses/PANDA-LICENSE.txt) and [Allegro](licenses/ALLEGRO-LICENSE.txt) demonstrations.

## Typography and film

The site and the film use Inter and Inter Tight, distributed under the SIL Open Font License 1.1. The [Inter license](fonts/inter-OFL.txt) and [Inter Tight license](fonts/intertight-OFL.txt) accompany the fonts.

The edited film includes a separate studio view of the reconstructed vessels, a held pose inspected from another angle, and a closer replay of the simulated gripper. The pen holder and tumbler depict the same object in two recordings. The mobile dual-arm example uses programmed control and begins with the cup already held. The separate Panda tumbler sequence shows a policy trained in simulation. All sound effects were synthesized for this film.
