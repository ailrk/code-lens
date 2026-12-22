// Java on Maven Central (shared/maven.js).
import { maven } from '../shared/maven.js';

export const registry = maven({
  site: 'maven', title: 'Java', example: 'com.google.guava:guava',
  catalog: {
    'Libraries': [
      ['com.google.guava:guava', 'Google’s core libraries for Java'],
      ['com.fasterxml.jackson.core:jackson-databind', 'JSON data binding'], ['com.google.code.gson:gson', 'JSON for Java objects'],
      ['org.slf4j:slf4j-api', 'Logging facade'], ['ch.qos.logback:logback-classic', 'Logging'], ['org.projectlombok:lombok', 'Less boilerplate'],
      ['io.reactivex.rxjava3:rxjava', 'Reactive extensions'], ['com.github.ben-manes.caffeine:caffeine', 'High performance cache'],
      ['com.google.dagger:dagger', 'Dependency injection, at compile time'], ['org.jsoup:jsoup', 'HTML parser'],
    ],
    'Web and networking': [
      ['org.springframework:spring-core', 'The Spring framework’s core'], ['io.netty:netty-all', 'Asynchronous networking'],
      ['com.squareup.retrofit2:retrofit', 'Type-safe HTTP client'], ['io.vertx:vertx-core', 'Reactive toolkit'],
      ['org.eclipse.jetty:jetty-server', 'Web server'], ['io.javalin:javalin', 'A light web framework'],
    ],
    'Testing': [
      ['org.junit.jupiter:junit-jupiter-api', 'JUnit 5'], ['org.mockito:mockito-core', 'Mocks'], ['org.assertj:assertj-core', 'Fluent assertions'],
    ],
  },
});
