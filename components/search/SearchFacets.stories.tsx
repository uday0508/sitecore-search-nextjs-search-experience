import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { SearchFacets } from './SearchFacets';

const meta: Meta<typeof SearchFacets> = {
  title: 'Search/SearchFacets',
  component: SearchFacets,
  parameters: { layout: 'padded' },
};
export default meta;

type Story = StoryObj<typeof SearchFacets>;

export const Default: Story = {
  args: {
    facets: [
      {
        name: 'type',
        label: 'Content type',
        values: [
          { value: 'doc', label: 'Documentation', count: 42 },
          { value: 'blog', label: 'Blog', count: 17 },
          { value: 'video', label: 'Video', count: 5 },
        ],
      },
    ],
    selected: { type: ['doc'] },
    onToggle: () => {},
  },
};

export const Empty: Story = {
  args: { facets: [], selected: {}, onToggle: () => {} },
};