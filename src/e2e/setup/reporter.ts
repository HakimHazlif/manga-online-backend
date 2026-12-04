import type { AggregatedResult, Test, TestCaseResult } from '@jest/test-result'

const green = '\x1b[32m'
const red = '\x1b[31m'
const yellow = '\x1b[33m'
const reset = '\x1b[0m'

export default class E2EReporter {
  onTestCaseResult(test: Test, testCaseResult: TestCaseResult): void {
    const name = [...testCaseResult.ancestorTitles, testCaseResult.title].join(
      ' › '
    )

    const duration = testCaseResult.duration
      ? ` (${testCaseResult.duration} ms)`
      : ''

    if (testCaseResult.status === 'passed') {
      process.stdout.write(`${green}✓ ${name}${duration}${reset}\n`)
    } else if (testCaseResult.status === 'failed') {
      process.stdout.write(`${red}x ${name}${duration}${reset}\n`)
    } else if (testCaseResult.status === 'pending') {
      process.stdout.write(`${yellow}○ ${name}${reset}\n`)
    }
  }

  onRunComplete(
    _testContexts: Set<unknown>,
    _results: AggregatedResult
  ): void {}
}
