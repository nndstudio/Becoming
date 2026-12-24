/**
 * His tools, by his own word (2026-12-24: "highlight my coding skills in react.js, angular , backbone , GSAP, type
 * kit, css, scss, PHP, Wordpress , drupal, Shopify … adobe after effects, cinema 4d etc."), and a few lines in each:
 * examples written for this scene, all about one thing, his emblem; never a client's code.
 */
export const WALL = `import { useRef, useState } from 'react'
export function Kiosk({ vehicles, onCompare }) {
  const [pair, setPair] = useState([0, 1])
  const stage = useRef(null)
  return (
    <section ref={stage} aria-label="Compare">
      {vehicles.map((v, k) => (
        <button key={v.id} aria-pressed={pair.includes(k)}>
          {v.name}
        </button>
      ))}
    </section>
  )
}
gsap.timeline({ scrollTrigger: { scrub: 1, pin: true } })
  .from('.word', { yPercent: 112, stagger: 0.06 })
  .to(camera.position, { z: 4, ease: 'power3.inOut' })
.stage { display: grid; place-items: center; }
.word { transform: translateZ(0); color: var(--gold); }
void main() {
  vec3 q = mix(position, scatter, 1.0 - ease(uForm));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
}
<?php get_header(); while (have_posts()) : the_post(); ?>
  <article <?php post_class('story'); ?>><?php the_content(); ?>`
export const SKILLS: [string, string[]][] = [
  ['Code', ['React.js', 'Angular', 'Backbone.js', 'GSAP', 'Typekit', 'CSS', 'SCSS']],
  ['Platforms', ['PHP', 'WordPress', 'Drupal', 'Shopify']],
  ['Motion and 3D', ['After Effects', 'Cinema 4D']]
]
export const SNIP: Record<string, string> = {
  'React.js': `export function Emblem({ turn }) {\n  const mark = useRef(null)\n  useFrame(() => {\n    mark.current.rotation.y = turn\n  })\n  return <mesh ref={mark} geometry={nn} />\n}`,
  Angular: `@Component({\n  selector: 'nn-emblem',\n  template: \`<svg [style.rotate]="turn()">\n    <path [attr.d]="outline" /></svg>\`\n})\nexport class Emblem {\n  turn = input(0)\n}`,
  'Backbone.js': `var Emblem = Backbone.View.extend({\n  className: 'emblem',\n  initialize: function () {\n    this.listenTo(this.model,\n      'change:turn', this.render)\n  }\n})`,
  GSAP: `gsap.timeline({ repeat: -1, yoyo: true })\n  .to('.emblem', {\n    rotationY: 360,\n    ease: 'power3.inOut',\n    duration: 2.4\n  })`,
  Typekit: `<link rel="stylesheet"\n  href="https://use.typekit.net/kit.css">\nh1 {\n  font-family: "bodoni-urw", serif;\n  font-weight: 700;\n}`,
  CSS: `.emblem {\n  transform-style: preserve-3d;\n  animation: turn 6s linear infinite;\n}\n@keyframes turn {\n  to { transform: rotateY(1turn); }\n}`,
  SCSS: `$gold: #f1d58c;\n@mixin lit($c: $gold) {\n  color: $c;\n  text-shadow: 0 0 1em rgba($c, .5);\n}\n.emblem { &:hover { @include lit; } }`,
  PHP: `<?php\n$emblem = [\n  'name' => 'NN Design',\n  'turn' => 360,\n];\necho json_encode($emblem);`,
  WordPress: `<?php\nadd_action('init', function () {\n  register_post_type('work', [\n    'public' => true,\n    'supports' => ['title', 'editor'],\n  ]);\n});`,
  Drupal: `{# node--work.html.twig #}\n<article{{ attributes.addClass('work') }}>\n  {{ title_prefix }}\n  <h2>{{ label }}</h2>\n  {{ content.field_emblem }}\n</article>`,
  Shopify: `{% for product in collection.products %}\n  <a href="{{ product.url }}">\n    {{ product.title }}\n    {{ product.price | money }}\n  </a>\n{% endfor %}`,
  'After Effects': `// expression: rotationY\nfreq = 0.4;\nlinear(Math.sin(time * freq),\n  -1, 1, -38, 38)`,
  'Cinema 4D': `import c4d\n\ndef main():\n    nn = op.GetObject()\n    nn[c4d.EXTRUDEOBJECT_EXTRUSIONOFFSET] = 24\n    c4d.EventAdd()`
}
