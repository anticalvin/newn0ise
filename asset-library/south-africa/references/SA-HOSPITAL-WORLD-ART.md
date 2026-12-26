# Hospital World Art — Wave 25C
## Purpose
The user wants detailed, recognisably South African hospitals, not generic shells with a hospital sign. These original modular static visual models are intended to support public interiors, a believable scene of arrival and recovery, and ordinary visits. They are fictional game art, not real facility floorplans, technical clinical equipment, medical guidance, safety/security specifications, or a claim of gameplay implementation.

## Regional visual identity
- Cape Town district facilities: courtyard-oriented buildings, layered neutral and ochre floors, restrained blue/green wayfinding, covered approach and daylit waiting. Older wards and newer civic wings can coexist, with care and repair independent of public/private status.
- Gauteng: stronger multi-storey civic massing, pedestrian concourse and waiting hub, color-coded orientation, exposed concrete/brick/glazed halls, busy reception with quiet visitor areas.
- Durban and coastal KZN: broad shaded public arrival, sheltered circulation, light interior finishes and durable details, ventilated visual forms and welcoming foyer.
- Small-town or regional: compact entrance/hall, adaptable waiting, recovery and public service modules. Let actual mapped site and geography determine scale and type. Avoid replacing true buildings indiscriminately or assigning a stereotyped maintenance state to a community.

## Six modular families
1. Original hospital exterior, entrance and forecourt art, separate public and emergency visual approach. Reuse existing vehicle directory and ambulance model rather than duplicating vehicles.
2. Public reception, waiting, admissions/discharge, lift/corridor, public amenities and wayfinding props.
3. Recovery room/ward visual arrangements: detailed beds, lockers, linen, visitor chairs, privacy screens, nonfunctional workstation and lighting art.
4. Emergency waiting/examination cutaways and static stretcher, cabinet, partition and generic equipment model shells.
5. Diagnostic and pharmacy/public clinic visual room and equipment art only. No real drug labels, identifiable records, medical instructions, working devices or diagnostic claims.
6. Coherent original facility interior studies and adaptable architectural connections; fictional representative cutaways rather than a literal reconstruction of any real hospital.
All screens, equipment, people-facing identifiers and pharmacy items are visual fiction. No treatment simulation is inferred from the objects.

## Source audit: main e4fc1fe63452fd7b798d02d9ec31071c21c3cfa3
- `projects/templates/open-world/rescue.js` already handles the fictional game recovery loop: ambulance scenes for the "shot" ending; nearest mapped hospital or clinic; `ground()` estimates the frontage via road and building polygon, `arrive()` walks its scene to the exterior door then fades, and `leave()` advances time and begins the discharge from that exterior door. There is no implemented hospital room traversal in that path. The existing art can give the sequence a coherent entrance and a short recovery/discharge scene without introducing another parallel health system. If an authored entrance is available, bind a stable explicit door/arrival/exit record to the existing POI; fallback to existing safe logic for uncertain or distant facilities.
- `billFor()` and `Purse` already enforce capped nonnegative game cost/one-time debit semantics, including zero-cash and previous confiscation. Preserve those, timeout/skip handling, state cleanup, invulnerability and return of player control; do not turn art into new payment logic. Do not claim this is actual South African healthcare pricing.
- `ko.js` distinguishes ordinary knockout and ambulance scenes; preserve the user's requested stable recovery behavior, keep normal KO/respawn paths working and avoid a second KO loop. Public facility entry is not a crime or combat scenario.
- `places.js` already recognizes mapped named hospitals/clinics and visible ground-level frontage, `map.js` classifies health destinations, and `lots.js` treats public facilities distinctly. `indoors.js`/ `insides.js` protect many actual public/health sites from generic break-in interiors. Preserve this. If the coding agent builds a public hospital interior, create an appropriate public-venue plan associated with the existing host identity, not a residential or burglary floor plan. Never expose records or make real hospital security systems playable.
- Use existing tile/Kit/Stage and baked asset allocation; select only compatible models. Static art variants can snap to actual host footprints/doors; a full large fictional model must not be overlaid onto a real building. Connect correct public paths and actual road/forecourt grade, avoid floating slabs, lane intrusion, grass on decking, repeated doors or hidden blockers. Art detail should not become gameplay collision unless physically required.

## Game acceptance scenarios
- Walk from real playable pavement to a visible eligible hospital entrance, reception/waiting and a public corridor without loading regressions or camera/door collision; exit to the same valid outside anchor. Test near terrain slope, chair/bed clearance and elevator access only if functional implementation exists.
- Recovery scene must progress once (normal ending/skip), restore control, avoid repeated debit, work at R0, and return a valid exterior location after save/reload or missing facility. The art can be optional if tile or venue is unavailable; never hold recovery hostage to streaming.
- Public visitors/staff should be ordinary actors with stable destinations and non-hostile public roles. Maintain distinct real public hospitals and fictional story sites. Test door and corridor path with keyboard/controller, bed props and seating collision, daylight/night appearance and stream budgets.
- Existing emergency charge rules and safe outcomes remain implementation requirements, not real-world representations. Test actual rendered runtime and controller; these asset models and static geometry probes alone do not verify gameplay/medical operation/accessibility code compliance.

## Local public architecture references
- [Mitchells Plain Hospital, Munnik Visser Architects](https://munnikvisser.co.za/projects/mitchels-plain-hospital/): regional landscape and public care architecture.
- [Vredenburg Hospital, Wolff Architects](https://www.wolffarchitects.co.za/projects/all/vredenburg-hospital/): natural light, garden outlook and adaptable forms.
- [Western Cape health infrastructure discussion](https://www.westerncape.gov.za/health-wellness/article/debate-western-cape-health-infrastructure): choices of public waiting space and privacy.
- [Khayelitsha Hospital official government opening](https://www.gov.za/news/media-statements/new-khayelitsha-hospital-officially-opened-17-apr-2012): public transport context and district scale.
- [Bertha Gxowa Hospital, HLM Africa](https://hlmafrica.com/excellence/completed-projects/bertha-gxowa-hospital/): multi-storey public waiting/arrival architectural reference.
- [Orchards Clinic, Ntsika Architects](https://ntsika.co.za/orchards): modern community healthcare courtyard and visual warmth.
- [Lenasia day hospital, Aziz Tayob Architects](https://tayob.co.za/projects/lenasia-hospital/): historically grounded color-coded public wayfinding inspiration, not copied floorplans.
- [Durban region Umkhumbane, ZAI Architects](https://www.zaiarchitects.co.za/umkhumbane.htm): sheltered light-filled public circulation inspiration.
- Each pack supplies separate reference/source guidance. No real floorplans, identities, or source imagery are included; use the references only for general visual context.
