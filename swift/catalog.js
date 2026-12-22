// Swift: a catalog, GitHub's search, any repository (shared/codebases.js).
import { codebases } from '../shared/codebases.js';

export const registry = codebases({
  site: 'swift', title: 'Swift', languages: ['Swift'],
  intro: { title: 'Read Swift packages as maps', text: 'Swift’s own libraries and well-known packages, drawn by lopan in your browser.' },
  catalog: {
    'Swift itself': [
      ['The standard library', 'stdlib/public/core: Array, String, Dictionary…', 'swiftlang/swift', '', 'stdlib/public/core', ['stdlib']],
      ['swift-syntax', 'Parse and generate Swift, and write macros', 'swiftlang/swift-syntax', '', 'Sources', ['compiler', 'macros']],
      ['swift-format', 'The formatter', 'swiftlang/swift-format', '', 'Sources', ['tools']],
      ['SwiftNIO', 'Event-driven networking', 'apple/swift-nio', '', 'Sources', ['network', 'async']],
      ['Argument Parser', 'Command-line arguments', 'apple/swift-argument-parser', '', 'Sources', ['cli']],
      ['Collections', 'Deques, ordered sets, heaps', 'apple/swift-collections', '', 'Sources', ['data structures']],
      ['Algorithms', 'Sequence and collection algorithms', 'apple/swift-algorithms', '', 'Sources', ['algorithms']],
      ['SwiftProtobuf', 'Protocol buffers', 'apple/swift-protobuf', '', 'Sources', ['serialization']],
    ],
    'Packages': [
      ['Vapor', 'A web framework', 'vapor/vapor', '', 'Sources', ['web', 'server']],
      ['Alamofire', 'HTTP networking', 'Alamofire/Alamofire', '', 'Source', ['http']],
      ['The Composable Architecture', 'State, actions and effects', 'pointfreeco/swift-composable-architecture', '', 'Sources', ['architecture']],
      ['Kingfisher', 'Downloading and caching images', 'onevcat/Kingfisher', '', 'Sources', ['images']],
      ['SnapKit', 'Auto Layout, in a DSL', 'SnapKit/SnapKit', '', 'Sources', ['ui']],
      ['RxSwift', 'Reactive programming', 'ReactiveX/RxSwift', '', 'RxSwift', ['reactive']],
      ['SwiftLint', 'The linter', 'realm/SwiftLint', '', 'Source', ['tools']],
    ],
  },
  style: { accent: '#f05138', top: '4px solid #f05138', font: '-apple-system, "SF Pro Text", system-ui, "Segoe UI", sans-serif' },
});
