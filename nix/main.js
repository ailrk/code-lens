// The Nix page: shared/site.js, told about Nix by catalog.js.
import { site } from '../shared/site.js';
import { registry } from './catalog.js';

site(registry);
