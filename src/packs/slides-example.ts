// A neutral starter exercises real blocks, not a second slide-only content schema.
import type { KageDoc } from '../engine/types.ts';

/** Fresh objects protect the shipped fixture when a caller edits its copy. */
export function slidesExample(): KageDoc {
  return {
    kages: '1.0', kind: 'slides', id: 'block-presentation', title: 'Present the evidence', system: 'core@1', root: 'slides',
    brief: { mode: 'experience', notes: 'All figures are illustrative.' },
    blocks: {
      slides: { type: 'slides', props: { label: 'Present the evidence' }, slots: { children: ['opening', 'evidence', 'section', 'comparison', 'picture', 'quote', 'number'] } },
      opening: { type: 'slide', props: { title: 'Present the evidence', layout: 'title', notes: 'SPEAKER NOTE: These are illustrative examples, not measured results.' } },
      evidence: { type: 'slide', props: { title: 'A chart, a mechanism and a picture', layout: 'two-column', notes: 'SPEAKER NOTE: Connect the chart to the mechanism.' }, slots: { children: ['trend'], secondary: ['flow', 'picture-small'] } },
      trend: { type: 'bar-chart', props: { label: 'Illustrative deliveries', items: [{ label: 'Before', value: 3 }, { label: 'After', value: 7 }] } },
      flow: { type: 'diagram', props: { label: 'Illustrative workflow', nodes: [{ id: 'a', label: 'Observe' }, { id: 'b', label: 'Decide' }], edges: [{ from: 'a', to: 'b', label: 'evidence' }] } },
      'picture-small': { type: 'image', props: { src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAUAAAAC0CAIAAABqhmJGAAADiElEQVR4nO3TsW1VYRCEUXdBSD8k9EFEKRRAVWSkBERkboACEML+3+K5c/dIp4CVdr6n5x/fgFJP8QuAYwKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKmxs8vH18ufu3bEDAFXpXuqowFzHUdd7unZAFzUYP13rhhAXM54+neOGMBcy3/td77NSxgLuQN6r1ZwwLmKt6s3js1LGAu4Y3rvU3DAiYvUu89GhYwYcF6b9CwgAkT8CMETFK83vaGBUxMvNsbNCxgYuLRChjOxaMVMByKF3uPhgVMRjxXAcOheKu3aVjABMRDFTCci4cqYDgXD1XAcC4eqoDhXDxUAcO5eKgChnPxUAUM5+KhChjOxUMVMJyLhypgOBcPVcBwLh6qgOFcPFQBw7l4qAKGh8RbvUG9zwImJZ6rgOEh8WLb630WMEHxaAUM5+LRChgeEu+2ut5nAROn3kcImDABP0LA5Kn3mIC5BPWeETBXod4DAuZC1PtaAuZa1PsqAuZy1PtyAuaipPsSAua61PtPAqaAbv9GwNSQ7p8EDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMWevv/6BZQSMBQTMBQbDvj9p8/sFJ/yTgJmRnzKOwmYGfEp7yRgZsSnvJOAmRGf8k4CZkZ8yjsJmBnxKe8kYGbEp7yTgJkRn/JOAmZGfMo7CZgZ8SnvJGBmxKe8k4CZEZ/yTgJmRnzKOwmYGfEp7yRgZsSnvJOAmRGf8k4CZkZ8yjsJmBnxKe8kYGbEp7yTgJkRn/JOAmZGfMo7CZgZ8SnvJGBmxKe8k4CZEZ/yTgJmRnzKOwmYGfEp7yRgZsSnvJOAmRGf8k4CZkZ8yjsJmBnxKe90z4C/fngHQQIWMMUELGCKCVjAFBOwgCkmYAFTTMACplhrwBcR/x/LCVjAFBOwgCkmYAFTTMACppiABUwxAQuYYgIWMMUELGCKCVjAFBOwgCkmYAFTTMACppiABUwxAQP/JmAoJmAoJmAoJmAoJmAoJmAoJmAoJmAoJmAoJmAoJmAoJmAoJmAoJmAo9hvRANsizeg6DQAAAABJRU5ErkJggg==', alt: 'Illustrative geometric landscape', fit: 'contain' } },
      section: { type: 'slide', props: { title: 'Compare the options', layout: 'section' } },
      comparison: { type: 'slide', props: { title: 'Keep one idea per slide', layout: 'content' }, slots: { children: ['paragraph'] } },
      paragraph: { type: 'text', props: { text: 'Use normal charts, diagrams, images and tables. Put speaking detail in notes. Split dense content before presenting.' } },
      picture: { type: 'slide', props: { title: 'Images carry a point', layout: 'media' }, slots: { children: ['image'] } },
      image: { type: 'image', props: { src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAUAAAAC0CAIAAABqhmJGAAADiElEQVR4nO3TsW1VYRCEUXdBSD8k9EFEKRRAVWSkBERkboACEML+3+K5c/dIp4CVdr6n5x/fgFJP8QuAYwKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKGYgKmxs8vH18ufu3bEDAFXpXuqowFzHUdd7unZAFzUYP13rhhAXM54+neOGMBcy3/td77NSxgLuQN6r1ZwwLmKt6s3js1LGAu4Y3rvU3DAiYvUu89GhYwYcF6b9CwgAkT8CMETFK83vaGBUxMvNsbNCxgYuLRChjOxaMVMByKF3uPhgVMRjxXAcOheKu3aVjABMRDFTCci4cqYDgXD1XAcC4eqoDhXDxUAcO5eKgChnPxUAUM5+KhChjOxUMVMJyLhypgOBcPVcBwLh6qgOFcPFQBw7l4qAKGh8RbvUG9zwImJZ6rgOEh8WLb630WMEHxaAUM5+LRChgeEu+2ut5nAROn3kcImDABP0LA5Kn3mIC5BPWeETBXod4DAuZC1PtaAuZa1PsqAuZy1PtyAuaipPsSAua61PtPAqaAbv9GwNSQ7p8EDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMUEDMWevv/6BZQSMBQTMBQbDvj9p8/sFJ/yTgJmRnzKOwmYGfEp7yRgZsSnvJOAmRGf8k4CZkZ8yjsJmBnxKe8kYGbEp7yTgJkRn/JOAmZGfMo7CZgZ8SnvJGBmxKe8k4CZEZ/yTgJmRnzKOwmYGfEp7yRgZsSnvJOAmRGf8k4CZkZ8yjsJmBnxKe8kYGbEp7yTgJkRn/JOAmZGfMo7CZgZ8SnvJGBmxKe8k4CZEZ/yTgJmRnzKOwmYGfEp7yRgZsSnvJOAmRGf8k4CZkZ8yjsJmBnxKe90z4C/fngHQQIWMMUELGCKCVjAFBOwgCkmYAFTTMACplhrwBcR/x/LCVjAFBOwgCkmYAFTTMACppiABUwxAQuYYgIWMMUELGCKCVjAFBOwgCkmYAFTTMACppiABUwxAQP/JmAoJmAoJmAoJmAoJmAoJmAoJmAoJmAoJmAoJmAoJmAoJmAoJmAoJmAo9hvRANsizeg6DQAAAABJRU5ErkJggg==', alt: 'Illustrative geometric landscape', fit: 'contain' } },
      quote: { type: 'slide', props: { title: 'Make the argument visible', layout: 'quote' }, slots: { children: ['words'] } },
      words: { type: 'markdown', props: { text: '> One idea, supported by evidence.\n\n— Illustrative author guidance.' } },
      number: { type: 'slide', props: { title: 'One next step', layout: 'big-number' }, slots: { children: ['metric'] } },
      metric: { type: 'stat', props: { label: 'Next action', value: '1', caption: 'Replace illustrative content with your evidence.' } },
    },
  };
}
