# 16 on Bree — LUS & LIG terrace furniture

Original n0ise runtime art, metres, Y-up. Four GLBs generated through the authorized current headless CLI from the editable `native/*.pipe` recipes; `author.py` regenerates the sources without executing the CLI. The headrest of LUS faces +Z. All four models are centered at floor level, use embedded textures, and share 15 material batches. Total 47,360 triangles and 1,972,960 bytes. Repeated native builds produce byte-identical GLBs. Source recipes are the editable master, not the GLBs.

The actual penthouse places four linen chaise lounges, two limestone and brass tables, four geometric bronze lanterns and two terracotta aloe bowls. `suite-props.js` seats them at the deck elevation with a synchronous fallback; the 12 static placements use instanced meshes from four files and the collision reservations in `homeplan.js`. Use the existing n0ise CLI access mechanism (never put a credential in code or assets).

The models are static environmental art, not furniture or general-purpose physics simulations. The native lint reports material-group AABB overlaps and thin decorative layers at intentionally seated parts; the independent exported-mesh audit passed finite buffers, normal/UV/index coverage, nondegenerate triangles, and zero-height floor contact. See the penthouse handoff and regression tools for evidence.
