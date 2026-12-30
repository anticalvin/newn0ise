# Neural-Net: Geometry of Belonging / visual production plates

**Documents, not game assets.** The nine-page illustrated `NEURAL-NET_LIMINAL_CITY_VISUAL_ATLAS.pdf` supplements the permanent `DREAMS-PRESENCE-AND-PLACE.md` directive. It specifically addresses the owner's feedback that the cities look alike: topological plan and section, landmark silhouette, material, light, terrain and actual ordinary social use are the distinguishing features. No new world or model pack was created.

Modes of evidence:
- **Actual archived WebGL**: the previously captured Neural-Net browser screenshots from the visual archive, plus Green Distance actual browser proof and the matched-grade Reservoir exposure study. Historical images are labeled historic. They do not claim current public deployment.
- **Comparables**: where no independent current image of Elm Close, Flooded City or Rooftops was available, a different existing scene is explicitly labeled comparable, alongside an original target section. Attempted newly rendered Eastern District and Elm Close fixtures reached separate 75-second deadlines during concurrent release work; the new fixture was stopped. No fabricated images.
- **Owner reference**: supplied older-game screenshot; title/build not independently confirmed. It is shown as visual analysis only.
- **Real photographs**: exact credited Creative Commons files, shown resized to fit, not converted into project textures or models. Source link and license accompany each photo.
- **Original diagrams**: authored by the assistant for this production note, illustrative and not measured maps, real or gameplay geometry. They convey the required differences and acceptance checks rather than suggesting implemented changes.

## Photograph permissions and attribution

| Photograph | Creator | License | Source |
|---|---|---|---|
| Cape Town, City Bowl – panoramio.jpg | Scott Marsland | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Cape_Town,_City_Bowl_-_panoramio.jpg) |
| HK Nathan Road 1991.jpg | rogerwp | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:HK_Nathan_Road_1991.jpg) |
| Charing Cross station concourse 01.jpg | The wub | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Charing_Cross_station_concourse_01.jpg) |
| Empty swimming pool at Kuntatalo.jpg | JIP | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Empty_swimming_pool_at_Kuntatalo.jpg) |

The separately licensed photographs remain under their listed terms; the unaltered photos are presented alongside analysis in a collective reference document. All four downloaded originals were opened and checked; exact file hashes are in `visual_reference_manifest.json`. No external commercial game assets, screenshot files, soundtrack or models were fetched. [Rockstar's official San Andreas gallery](https://www.rockstargames.com/games/sanandreas) is linked for visual study; the original author-supplied older-game reference is distinct from Rockstar's publisher material.

Source generator: `make_visual_atlas.py` (ReportLab, Pillow). The source figures copied exactly from the selected archives are under `figures/runtime`, `figures/owner` and `figures/photos`; the image manifest uses relative paths. This is a reproducible documentation directory, not a game asset pack. From this directory run `python3 make_visual_atlas.py` to rebuild the PDF. Relative local figures are read; network and protected N0ISE CLI are not required. The licensed reference photographs are stored as original-byte files. Do not copy them into runtime resource folders. These photos and visual diagrams are reference documents, not runtime resources; preserve the existing asset index, rights and actual project code.
