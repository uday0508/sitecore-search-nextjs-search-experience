import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { SearchBox } from './SearchBox';

const meta: Meta<typeof SearchBox> = {
  title: 'Search/SearchBox',
  component: SearchBox,
  parameters: { layout: 'padded' },
};
export default meta;

type Story = StoryObj<typeof SearchBox>;

export const Empty: Story = {
  args: {
    value: '',
    suggestions: [],
    onCommit: () => {},
    onSuggestionSelect: () => {},
  },
};

export const WithSuggestions: Story = {
  args: {
    value: 'site',
    suggestions: [
      { text: 'sitecore search', freq: 42 },
      { text: 'sitecoreai', freq: 17 },
      { text: 'sitecore cloud sdk', freq: 9 },
    ],
    onCommit: () => {},
    onSuggestionSelect: () => {},
  },
};