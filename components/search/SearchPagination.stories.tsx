import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { SearchPagination } from './SearchPagination';

const meta: Meta<typeof SearchPagination> = {
  title: 'Search/SearchPagination',
  component: SearchPagination,
  parameters: { layout: 'padded' },
};
export default meta;

type Story = StoryObj<typeof SearchPagination>;

export const Middle: Story = {
  args: { page: 3, pageSize: 12, total: 240, onPageChange: () => {} },
};
export const FirstPage: Story = {
  args: { page: 1, pageSize: 12, total: 240, onPageChange: () => {} },
};
export const SinglePage: Story = {
  args: { page: 1, pageSize: 12, total: 5, onPageChange: () => {} },
};