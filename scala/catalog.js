// Scala on Maven Central (shared/maven.js). Its artifacts carry the Scala
// version they are built for: cats-core_3 for Scala 3, _2.13 for 2.13.
import { maven } from '../shared/maven.js';

export const registry = maven({
  site: 'scala', title: 'Scala', example: 'org.typelevel:cats-core_3',
  details: '<p>A Scala artifact’s name ends in the Scala version it was built for: <code>cats-core_3</code> for Scala 3, <code>cats-core_2.13</code> for 2.13.</p>',
  catalog: {
    'Typelevel': [
      ['org.typelevel:cats-core_3', 'Functional abstractions'], ['org.typelevel:cats-effect_3', 'The IO monad, and a runtime'],
      ['co.fs2:fs2-core_3', 'Functional streams'], ['org.http4s:http4s-core_3', 'HTTP, functionally'],
      ['io.circe:circe-core_3', 'JSON'], ['org.tpolecat:doobie-core_3', 'JDBC, functionally'],
    ],
    'ZIO': [
      ['dev.zio:zio_3', 'Type-safe, composable effects'], ['dev.zio:zio-streams_3', 'Streams'],
    ],
    'Libraries': [
      ['org.apache.pekko:pekko-actor_3', 'Actors'], ['com.lihaoyi:os-lib_3', 'Files and processes'],
      ['com.lihaoyi:upickle_3', 'JSON and binary serialization'], ['com.softwaremill.sttp.tapir:tapir-core_3', 'HTTP endpoints as values'],
      ['dev.optics:monocle-core_3', 'Optics'], ['com.github.scopt:scopt_3', 'Command line parsing'],
    ],
    'Testing': [
      ['org.scalameta:munit_3', 'Tests'], ['org.scalatest:scalatest-core_3', 'Tests'],
    ],
  },
});
