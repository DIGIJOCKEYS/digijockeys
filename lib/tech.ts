/**
 * Technologies with a logo in /public/icon/tech (simple-icons, CC0). color null = too dark to show on the dark theme, so it takes the text colour.
 * A name that is not listed still works and gets a plain code icon.
 */
export const TECHNOLOGIES: Array<{ name: string; file: string; color: string | null; alias?: string }> = [
  { name: 'React', file: 'react', color: '#61dafb', alias: 'reactjs' },
  { name: 'Next.js', file: 'nextdotjs', color: null, alias: 'next' },
  { name: 'TypeScript', file: 'typescript', color: '#3178c6' },
  { name: 'JavaScript', file: 'javascript', color: '#f7df1e', alias: 'js' },
  { name: 'Tailwind CSS', file: 'tailwindcss', color: '#06b6d4', alias: 'tailwind' },
  { name: 'Supabase', file: 'supabase', color: '#3fcf8e' },
  { name: 'Firebase', file: 'firebase', color: '#dd2c00' },
  { name: 'Node.js', file: 'nodedotjs', color: '#5fa04e', alias: 'node' },
  { name: 'Express', file: 'express', color: null, alias: 'expressjs' },
  { name: 'Laravel', file: 'laravel', color: '#ff2d20' },
  { name: 'CodeIgniter', file: 'codeigniter', color: '#ef4223' },
  { name: 'PHP', file: 'php', color: '#777bb4' },
  { name: 'MySQL', file: 'mysql', color: '#4479a1' },
  { name: 'PostgreSQL', file: 'postgresql', color: '#4169e1', alias: 'postgres' },
  { name: 'MongoDB', file: 'mongodb', color: '#47a248' },
  { name: 'WordPress', file: 'wordpress', color: '#21759b' },
  { name: 'Vue.js', file: 'vuedotjs', color: '#4fc08d', alias: 'vue' },
  { name: 'Vite', file: 'vite', color: '#646cff' },
  { name: 'Bootstrap', file: 'bootstrap', color: '#7952b3' },
  { name: 'HTML5', file: 'html5', color: '#e34f26', alias: 'html' },
  { name: 'CSS', file: 'css', color: '#663399', alias: 'css3' },
  { name: 'Python', file: 'python', color: '#3776ab' },
  { name: 'Flutter', file: 'flutter', color: '#02569b' },
  { name: 'Figma', file: 'figma', color: '#f24e1e' },
  { name: 'Vercel', file: 'vercel', color: null },
];

const normalize = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');

/** "nextjs", "Next.js" and "next" are the same technology. */
export const findTechnology = (name: string) => TECHNOLOGIES.find((tech) => [normalize(tech.name), tech.alias].includes(normalize(name)));
