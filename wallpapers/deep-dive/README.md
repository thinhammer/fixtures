# Deep Dive

A dolphin approaches in two jumps. As it sinks, the camera follows it underwater toward the reef. The descent continues past reef sharks, a manta ray and a turtle. In the twilight a humpback whale and a giant squid pass among the jellyfish. A wandering golden light in the abyss reveals an anglerfish. After the vents, the dolphin leads the way back up, leaps into the sunset and waves its tail.

The 90-second sequence loops as a whole or by scene. Pick **Scene** in the settings. The screen goes dark after five minutes.

## Animation

`contents/ui/DeepDiveView.qml` drives the clock and chapter transitions. The dolphin, twilight animals and anglerfish have their own components in that directory. Their artwork lives in `art/`. The anglerfish uses the lantern artwork, hinged fins and a foreshortened tail. The lure shares its transform with the stalk. The dolphin and anglerfish tails are part of their body artwork. The swim shader bends each tail without moving the face.

The water, sky, light and smoke are drawn by `contents/shaders/dive.frag`. After changing it, run `qsb --qt6 -o dive.frag.qsb dive.frag` in that directory. For the swimmers use `qsb --qt6 -o swim.frag.qsb swim.frag`.
