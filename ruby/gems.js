// RubyGems. rubygems.org does not let a web page read it (no search, no
// .gem files), so: a gem's versions and the repository it names come from
// deps.dev, its code from that GitHub repository at the version's tag, and
// the search is a gem's exact name (looked up as you type) and a list of
// well-known gems here.
//
//   #rack           the newest version
//   #rack@3.1.8     that version

import { LensError } from '../shared/lens.js';
import { versions, latest, repoOf } from '../shared/depsdev.js';
import { fromRepo, dirOf } from '../shared/repo.js';
import { readmeDoc } from '../shared/readme.js';

const G = (group, list) => list.map(([name, what]) => ({ name, what, href: name, group }));
const catalog = [
  ...G('Web', [['rails', 'Full-stack web framework'], ['sinatra', 'DSL for quick web applications'], ['rack', 'The interface between web servers and Ruby frameworks'],
    ['puma', 'A concurrent web server'], ['roda', 'Routing tree web toolkit'], ['hanami', 'A full-stack framework'], ['grape', 'REST-like APIs'], ['devise', 'Authentication for Rails']]),
  ...G('Data', [['activerecord', 'Rails’ object-relational mapping'], ['sequel', 'The database toolkit'], ['pg', 'PostgreSQL driver'], ['redis', 'Redis client'],
    ['sidekiq', 'Background jobs'], ['nokogiri', 'HTML and XML parser'], ['oj', 'Fast JSON'], ['dry-validation', 'Validation with schemas']]),
  ...G('Tools', [['rake', 'Make, in Ruby'], ['bundler', 'Manages a project’s gems'], ['rubocop', 'Linter and formatter'], ['thor', 'Command-line interfaces'],
    ['pry', 'A REPL'], ['rspec-core', 'Behaviour-driven testing'], ['minitest', 'The testing library'], ['sorbet', 'A type checker'], ['rbs', 'Type signatures'], ['jekyll', 'Static sites']]),
  ...G('Libraries', [['concurrent-ruby', 'Modern concurrency tools'], ['faraday', 'HTTP client'], ['httparty', 'HTTP, made fun'],
    ['zeitwerk', 'Code loader'], ['async', 'Concurrency with fibers'], ['tzinfo', 'Time zones'], ['i18n', 'Translation']]),
];

export const registry = {
  site: 'rubygems', title: 'RubyGems', origin: 'on RubyGems', where: '',
  caption: '<b>code-lens</b><span>for RubyGems</span>',
  placeholder: 'A gem’s name',
  intro: { title: 'Read a Ruby gem as a map', text: 'Type a gem’s name, or pick one below, and lopan draws its code in your browser, from its repository at the version’s tag. Not affiliated with RubyGems or Ruby Central.' },
  note: 'A link like <code>#rack@3.1.8</code> opens that version.',
  token: true,
  details: '<p>rubygems.org does not let a web page read it, so it cannot be searched from here: a gem’s exact name is looked up on deps.dev, which knows every gem’s versions and the repository it names. The map shows that GitHub repository at the version’s tag (or its default branch when there is no tag, and it says so).</p>',
  catalog,

  async exact(q) {
    if (!/^[\w.-]+$/.test(q)) return null;
    const v = await latest('rubygems', q);
    return v ? { name: q, href: q, version: v, what: 'On RubyGems' } : null;
  },
  versions: async name => (await versions('rubygems', name)).map(v => ({ label: v.version, href: `${name}@${v.version}` })),

  route: {
    bad: 'write rack or rack@3.1.8.',
    parse(r) { const m = /^([\w.-]+)(?:@([\w.-]+))?$/.exec(r); return m && { name: m[1], version: m[2] || '' }; },
    async open({ name, version }, say) {
      say('Asking deps.dev about ' + name);
      try { version = version || await latest('rubygems', name); }
      catch (err) { throw err.status === 404 ? new LensError(`RubyGems has no gem ${name}.`) : err; }
      if (!version) throw new LensError(`RubyGems has no gem ${name}.`);
      const where = await repoOf('rubygems', name, version);
      if (!where) throw new LensError(`${name} ${version} names no GitHub repository, and rubygems.org does not let a web page download the gem.`);
      const source = await fromRepo(where, { pkg: name, version, title: `${name} ${version}`, link: `https://rubygems.org/gems/${name}/versions/${version}`,
        find: entries => dirOf(entries, `${name}.gemspec`) }, say);
      // rubygems.org refuses to be shown in a frame: the gem's README, made here
      source.doc = readmeDoc(source, {
        name, version, install: `gem install ${name} -v ${version}`, base: source.base,
        links: [['RubyGems', `https://rubygems.org/gems/${name}/versions/${version}`], ['Repository', source.repo], ['Documentation', `https://www.rubydoc.info/gems/${name}/${version}`]],
        style: { accent: '#e9573f', top: '6px solid #e9573f', font: 'Roboto, "Helvetica Neue", Arial, sans-serif' },
      });
      return source;
    },
  },
};
