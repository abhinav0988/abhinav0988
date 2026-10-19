import type { FullResult, Reporter, TestCase, TestResult, TestStep } from '@playwright/test/reporter';
import fs from 'node:fs';
import path from 'node:path';

/** Count executed browser operations, not source-code occurrences or inferred controls. */
export default class SelfCareEvidenceReporter implements Reporter {
  private operations: Record<string, number> = {};
  private tests: { title: string; status: string }[] = [];
  onStepEnd(_test: TestCase, _result: TestResult, step: TestStep) {
    if (step.category !== 'pw:api' || step.error) return;
    const operation = /^(Click|Fill|Check|Uncheck|Select option|Press|Navigate to|Reload|Set viewport size)/i.exec(step.title)?.[1];
    if (operation) this.operations[operation.toLowerCase()] = (this.operations[operation.toLowerCase()] ?? 0) + 1;
  }
  onTestEnd(test: TestCase, result: TestResult) { this.tests.push({ title: test.title, status: result.status }); }
  onEnd(result: FullResult) {
    const folder = path.resolve(process.cwd(), '../../docs/self-care/evidence');
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, 'browser-interactions.json'), JSON.stringify({ status: result.status, scope: 'Focused Self-Care browser tests plus synthetic auth setup; successful executed operations only', operations: this.operations, tests: this.tests }, null, 2));
  }
}
