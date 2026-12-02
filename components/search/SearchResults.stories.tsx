import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { SearchResults } from './SearchResults';

const meta: Meta<typeof SearchResults> = {
  title: 'Search/SearchResults',
  component: SearchResults,
  parameters: { layout: 'padded' },
};
export default meta;

type Story = StoryObj<typeof SearchResults>;

const items = [
  { id: '1', entity: 'content', title: 'Getting started', description: 'Intro to Sitecore Search.', url: '/a' },
  { id: '2', entity: 'content', title: 'Facets', description: 'Modeling facets.', url: '/b' },
];

export const Default: Story = {
  args: { loading: false, error: null, items, keyphrase: 'facets', onResultClick: () => {} },
};
export const Loading: Story = {
  args: { loading: true, error: null, items: [], onResultClick: () => {} },
};
export const Empty: Story = {
  args: { loading: false, error: null, items: [], onResultClick: () => {} },
};
export const Error: Story = {
  args: { loading: false, error: 'Something broke', items: [], onResultClick: () => {} },
};