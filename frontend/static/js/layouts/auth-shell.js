/**
 * Auth layout (sign up, log in, password reset, invitations).
 */
import { $ } from '../core/dom.js';
import { bootCommon, runPage } from './shared.js';

export async function boot(init) {
  await bootCommon('auth');
  await runPage(init, { main: $('#main-content') });
}
