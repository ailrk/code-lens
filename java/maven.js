// Maven Central (Java, Kotlin, Scala). Neither its search nor its jars let a
// web page read them, so: an artifact's versions and the repository it
// names come from deps.dev, its code from that GitHub repository at the
// version's tag, and the search is an exact group:artifact (looked up as
// you type) and a list of well-known artifacts here.
//
//   #com.google.guava:guava                  the newest version
//   #com.google.guava:guava@33.0.0-jre       that version

import { LensError } from '../shared/lens.js';
import { versions, latest, repoOf } from '../shared/depsdev.js';
import { fromRepo, dirOf } from '../shared/repo.js';

const G = (group, list) => list.map(([name, what, tags]) => ({ name, what, href: name, group, tags }));
const catalog = [
  ...G('Libraries', [['com.google.guava:guava', 'Google\u2019s core libraries for Java'], ['org.apache.commons:commons-lang3', 'Helpers for java.lang'],
    ['com.fasterxml.jackson.core:jackson-databind', 'JSON data binding'], ['com.google.code.gson:gson', 'JSON for Java objects'],
    ['org.slf4j:slf4j-api', 'Logging facade'], ['ch.qos.logback:logback-classic', 'Logging'], ['org.projectlombok:lombok', 'Less boilerplate'],
    ['io.reactivex.rxjava3:rxjava', 'Reactive extensions'], ['com.github.ben-manes.caffeine:caffeine', 'High performance cache']]),
  ...G('Web and networking', [['org.springframework:spring-core', 'The Spring framework\u2019s core'], ['io.netty:netty-all', 'Asynchronous networking'],
    ['com.squareup.okhttp3:okhttp', 'HTTP client', ['kotlin']], ['com.squareup.retrofit2:retrofit', 'Type-safe HTTP client'],
    ['io.vertx:vertx-core', 'Reactive toolkit'], ['io.ktor:ktor-server-core', 'Asynchronous web framework', ['kotlin']], ['org.eclipse.jetty:jetty-server', 'Web server']]),
  ...G('Testing', [['org.junit.jupiter:junit-jupiter-api', 'JUnit 5'], ['org.mockito:mockito-core', 'Mocks'], ['org.assertj:assertj-core', 'Fluent assertions']]),
  ...G('Kotlin and Scala', [['org.jetbrains.kotlinx:kotlinx-coroutines-core', 'Coroutines', ['kotlin']], ['org.jetbrains.kotlinx:kotlinx-serialization-core', 'Serialization', ['kotlin']],
    ['io.arrow-kt:arrow-core', 'Functional companion to Kotlin', ['kotlin']], ['org.typelevel:cats-core_3', 'Functional abstractions', ['scala']],
    ['dev.zio:zio_3', 'Type-safe, composable effects', ['scala']], ['com.typesafe.akka:akka-actor_2.13', 'Actors', ['scala']]]),
];

export const registry = {
  site: 'maven', title: 'Maven Central', origin: 'on Maven Central', where: '',
  caption: '<b>code-lens</b><span>for Maven Central</span>',
  placeholder: 'group:artifact, like com.google.guava:guava',
  intro: { title: 'Read a JVM library as a map', text: 'Type an artifact\u2019s <code>group:artifact</code>, or pick one below, and lopan draws its Java, Kotlin or Scala code in your browser, from its repository at the version\u2019s tag. Not affiliated with Maven Central or Sonatype.' },
  note: 'A link like <code>#com.google.guava:guava@33.0.0-jre</code> opens that version.',
  token: true,
  details: '<p>Maven Central does not let a web page read its search or its jars, so an artifact\u2019s exact coordinates are looked up on deps.dev, which knows its versions and the repository it names. The map shows that GitHub repository at the version\u2019s tag, narrowed to the artifact\u2019s module when the repository holds several.</p>',
  catalog,

  async exact(q) {
    if (!/^[\w.-]+:[\w.-]+$/.test(q)) return null;
    const v = await latest('maven', q);
    return v ? { name: q, href: q, version: v, what: 'On Maven Central' } : null;
  },
  versions: async name => (await versions('maven', name)).map(v => ({ label: v.version, href: `${name}@${v.version}` })),

  route: {
    bad: 'write group:artifact, like com.google.guava:guava, or com.google.guava:guava@33.0.0-jre.',
    parse(r) { const m = /^([\w.-]+):([\w.-]+)(?:@([\w.+-]+))?$/.exec(r); return m && { group: m[1], artifact: m[2], version: m[3] || '' }; },
    async open({ group, artifact, version }, say) {
      const name = `${group}:${artifact}`;
      say('Asking deps.dev about ' + name);
      try { version = version || await latest('maven', name); }
      catch (err) { throw err.status === 404 ? new LensError(`Maven Central has no artifact ${name}.`) : err; }
      if (!version) throw new LensError(`Maven Central has no artifact ${name}.`);
      const where = await repoOf('maven', name, version);
      if (!where) throw new LensError(`${name} ${version} names no GitHub repository, and Maven Central does not let a web page download its sources.`);
      // the module directory: named after the artifact (or after it less a Scala suffix), with its build file
      const mod = artifact.replace(/_[23](\.\d+)?$/, '');
      const at = n => new RegExp(`(^|/)${mod.replace(/[.]/g, '\\.')}/${n}$`);
      const source = await fromRepo(where, { pkg: artifact, version, title: `${artifact} ${version}`, link: `https://central.sonatype.com/artifact/${group}/${artifact}/${version}`,
        find: entries => dirOf(entries, at('pom\\.xml'), at('build\\.gradle(\\.kts)?'), at('build\\.sbt')) }, say);
      source.doc = { url: `https://javadoc.io/doc/${group}/${artifact}/${version}`, label: 'Javadoc' };
      return source;
    },
  },
};
