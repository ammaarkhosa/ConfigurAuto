# Asset register

| Asset | Source / rights | Runtime use |
|---|---|---|
| public/models/CarConcept.glb · 11,778,688 bytes | Car Concept, Eric Chadwick / Darmstadt Graphics Group GmbH, 2024, CC BY 4.0. Marks excluded | On-demand shared reference GLB. Sixteen embedded PNGs. The active exterior uses Paint 1 Carmine and Paint 2 Carmine. Runtime clones materials before tinting |
| public/models/CREDITS.txt and CarConcept-LICENSE.md | Upstream notices and project attribution | Accessible in detailed viewer |
| ConceptCar / StudioStage | Locally constructed geometry | Lightweight concept vehicle, illustrative terrain and studio lighting |
| engineSound.js | Locally synthesized Web Audio oscillators | User-initiated engine profiles |
| VehicleImage | First-party concept silhouette or resolved external image | Optional provider images remain remote with provenance |
| Presenter image.jpeg | Private owner-supplied reference | Local authoring only. The facial-surface diagnostic embeds a cropped texture and stays outside the application tree. |

Original asset and licensing information are available in the [Khronos sample asset repository](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept). Exact licensed representations of the three catalogue vehicles were unavailable in the source checkout.

The three local generation photographs in public/photos are by Charles (usf1fan2), licensed CC BY 2.0. The Mustang JPEG is 205,330 bytes, Porsche 186,929 bytes and Corvette 167,260 bytes. Source links and credits accompany the images in public/photos/CREDITS.txt.

The preview substitutes alpha-blended glass for refraction to avoid an extra render pass. Reduced-motion mode redraws the configurator on demand. The studio scene redraws on demand.
