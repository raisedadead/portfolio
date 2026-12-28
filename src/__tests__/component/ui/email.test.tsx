import { Email } from '@/components/email';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vite-plus/test';

it('prints the address backwards against bots, and CSS turns it round for the visitor', () => {
  render(<Email />);
  expect(screen.getByText('ved.hsegurm@troppus')).toHaveClass('email-rtl');
});
