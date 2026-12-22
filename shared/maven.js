// Maven Central, for one of the languages that publish there (Java, Kotlin,
// Scala: each a page of its own, with its own list). Neither its search nor
// its jars let a web page read them, so: an artifact's versions and the
// repository it names come from deps.dev, its code from that GitHub
// repository at the version's tag, and the search is an exact
// group:artifact (looked up as you type) and the language's list here.
//
//   maven({ site, title (the language), example (an artifact),
//     catalog: { group: [[group:artifact, what, tags]] }, style })
//
//   #com.google.guava:guava                  the newest version
//   #com.google.guava:guava@33.0.0-jre       that version

import { LensError } from './lens.js';
import { versions, latest, repoOf } from './depsdev.js';
import { fromRepo, dirOf } from './repo.js';

export function maven({ site, title, example, catalog, details = '' }) {
  return {
    site, title, origin: 'on Maven Central', where: '',
    caption: `<b>code-lens</b><span>for ${title}</span>`,
    placeholder: `group:artifact, like ${example}`,
    intro: { title: `Read a ${title} library as a map`, text: `Type an artifact\u2019s <code>group:artifact</code> on Maven Central, or pick one below, and lopan draws its code in your browser, from its repository at the version\u2019s tag. Not affiliated with Maven Central or Sonatype.` },
    note: `A link like <code>#${example}@VERSION</code> opens that version.`,
    token: true,
    details: '<p>Maven Central does not let a web page read its search or its jars, so an artifact\u2019s exact coordinates are looked up on deps.dev, which knows its versions and the repository it names. The map shows that GitHub repository at the version\u2019s tag, narrowed to the artifact\u2019s module when the repository holds several.</p>' + details,
    catalog: Object.entries(catalog).flatMap(([group, list]) => list.map(([name, what, tags]) => ({ name, what, href: name, group, tags }))),

    async exact(q) {
      if (!/^[\w.-]+:[\w.-]+$/.test(q)) return null;
      const v = await latest('maven', q);
      return v ? { name: q, href: q, version: v, what: 'On Maven Central' } : null;
    },
    versions: async name => (await versions('maven', name)).map(v => ({ label: v.version, href: `${name}@${v.version}` })),

    route: {
      bad: `write group:artifact, like ${example}, or ${example}@VERSION.`,
      parse(r) { const m = /^([\w.-]+):([\w.-]+)(?:@([\w.+-]+))?$/.exec(r); return m && { group: m[1], artifact: m[2], version: m[3] || '' }; },
      async open({ group, artifact, version }, say) {
        const name = `${group}:${artifact}`;
        say('Asking deps.dev about ' + name);
        try { version = version || await latest('maven', name); }
        catch (err) { throw err.status === 404 ? new LensError(`Maven Central has no artifact ${name}.`) : err; }
        if (!version) throw new LensError(`Maven Central has no artifact ${name}.`);
        const where = await repoOf('maven', name, version);
        if (!where) throw new LensError(`${name} ${version} names no GitHub repository, and Maven Central does not let a web page download its sources.`);
        // the module directory: named after the artifact (less a Scala version suffix, or a Kotlin platform one), with its build file
        const mod = artifact.replace(/_[23](\.\d+)?$/, '').replace(/-(jvm|android|js|native)$/, '');
        const at = n => new RegExp(`(^|/)${mod.replace(/[.]/g, '\\.')}/${n}$`);
        const source = await fromRepo(where, { pkg: artifact, version, title: `${artifact} ${version}`, link: `https://central.sonatype.com/artifact/${group}/${artifact}/${version}`,
          find: entries => dirOf(entries, at('pom\\.xml'), at('build\\.gradle(\\.kts)?'), at('build\\.sbt')) }, say);
        const docs = `https://javadoc.io/doc/${group}/${artifact}/${version}`;
        source.doc = { url: docs, label: title === 'Java' ? 'Javadoc' : 'API docs',
          // a place in a Java file: its class's page (a member's anchor needs its parameter types)
          urlFor: title !== 'Java' ? null : sel => { const m = /(?:^|\/)java\/((?:[a-z_]\w*\/)+[A-Z]\w*)\.java$/.exec(sel.path); return m ? `${docs}/${m[1]}.html` : null; } };
        return source;
      },
    },
  };
}
