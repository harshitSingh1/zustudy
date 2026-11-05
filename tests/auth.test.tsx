import { screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderRoute } from './renderRoute';

describe('authentication pages', () => {
  it('renders the login page with heading', async () => {
    renderRoute('/login');
    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome back to your study space.' })).toBeInTheDocument();
  });

  it('renders the signup page with heading', async () => {
    renderRoute('/signup');
    expect(await screen.findByRole('heading', { level: 1, name: 'Your study journey starts here.' })).toBeInTheDocument();
  });

  it('renders the forgot password page with heading', async () => {
    renderRoute('/forgot-password');
    expect(await screen.findByRole('heading', { level: 1, name: 'Forgot your password?' })).toBeInTheDocument();
  });

  it('renders the verify email page with heading', async () => {
    renderRoute('/verify');
    expect(await screen.findByRole('heading', { level: 1, name: 'Verify your email.' })).toBeInTheDocument();
  });

  it('renders the reset password page with heading', async () => {
    renderRoute('/reset-password');
    expect(await screen.findByRole('heading', { level: 1, name: 'Set a new password.' })).toBeInTheDocument();
  });
});

describe('signup validation', () => {
  it('shows a validation error when email is empty', async () => {
    renderRoute('/signup');

    const emailInput = await screen.findByLabelText('Email address');
    fireEvent.blur(emailInput);

    expect(await screen.findByText('Please enter your email address.')).toBeInTheDocument();
  });

  it('shows a validation error for invalid email format', async () => {
    renderRoute('/signup');

    const emailInput = await screen.findByLabelText('Email address');
    fireEvent.change(emailInput, { target: { value: 'not-an-email' } });
    fireEvent.blur(emailInput);

    expect(await screen.findByText('Please enter a valid email address.')).toBeInTheDocument();
  });

  it('shows a name validation error for very short names', async () => {
    renderRoute('/signup');

    const nameInput = await screen.findByLabelText('Full name');
    fireEvent.change(nameInput, { target: { value: 'A' } });
    fireEvent.blur(nameInput);

    expect(await screen.findByText('Name must be at least 2 characters.')).toBeInTheDocument();
  });
});

describe('login validation', () => {
  it('shows a validation error when password is empty', async () => {
    renderRoute('/login');

    const emailInput = await screen.findByLabelText('Email address');
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.blur(emailInput);

    const passwordInput = screen.getByLabelText('Password');
    fireEvent.blur(passwordInput);

    expect(await screen.findByText('Please enter a password.')).toBeInTheDocument();
  });

  it('shows a validation error for empty email', async () => {
    renderRoute('/login');

    const emailInput = await screen.findByLabelText('Email address');
    fireEvent.blur(emailInput);

    expect(await screen.findByText('Please enter your email address.')).toBeInTheDocument();
  });
});

describe('password visibility toggle', () => {
  it('toggles password visibility on the login page', async () => {
    renderRoute('/login');

    const passwordInput = await screen.findByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleButton = screen.getByLabelText('Show password');
    fireEvent.click(toggleButton);

    expect(passwordInput).toHaveAttribute('type', 'text');

    const hideButton = screen.getByLabelText('Hide password');
    fireEvent.click(hideButton);

    expect(passwordInput).toHaveAttribute('type', 'password');
  });
});

describe('auth navigation links', () => {
  it('has a link from login to signup', async () => {
    renderRoute('/login');
    const link = await screen.findByRole('link', { name: 'Create an account' });
    expect(link).toHaveAttribute('href', '/signup');
  });

  it('has a link from signup to login', async () => {
    renderRoute('/signup');
    const link = await screen.findByRole('link', { name: 'Sign in' });
    expect(link).toHaveAttribute('href', '/login');
  });

  it('has a link from login to forgot password', async () => {
    renderRoute('/login');
    const link = await screen.findByRole('link', { name: 'Forgot password?' });
    expect(link).toHaveAttribute('href', '/forgot-password');
  });

  it('has a back to login link on forgot password', async () => {
    renderRoute('/forgot-password');
    const link = await screen.findByRole('link', { name: 'Back to sign in' });
    expect(link).toHaveAttribute('href', '/login');
  });

  it('has a back to login link on reset password', async () => {
    renderRoute('/reset-password');
    const link = await screen.findByRole('link', { name: 'Back to sign in' });
    expect(link).toHaveAttribute('href', '/login');
  });
});

describe('Google sign-in button', () => {
  it('renders the Google sign-in button on the login page', async () => {
    renderRoute('/login');
    const button = await screen.findByRole('button', { name: 'Continue with Google' });
    expect(button).toBeInTheDocument();
  });

  it('renders the Google sign-in button on the signup page', async () => {
    renderRoute('/signup');
    const button = await screen.findByRole('button', { name: 'Continue with Google' });
    expect(button).toBeInTheDocument();
  });
});

describe('OTP input', () => {
  it('renders six digit inputs on the verify page', async () => {
    renderRoute('/verify');
    const inputs = await screen.findAllByRole('textbox');
    expect(inputs).toHaveLength(6);
  });
});

describe('login mode switching', () => {
  it('switches between password and OTP modes', async () => {
    renderRoute('/login');

    // Initially in password mode
    expect(await screen.findByLabelText('Password')).toBeInTheDocument();

    // Switch to OTP mode
    const otpTab = screen.getByRole('radio', { name: 'Sign in with email OTP' });
    fireEvent.click(otpTab);

    // Password field should be gone, continue button should be present
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
  });
});
