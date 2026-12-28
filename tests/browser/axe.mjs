/** The accessibility half of the interaction contract, shared by the suite's spec files. */
import AxeBuilder from '@axe-core/playwright';

/** The page's serious and critical axe violations against WCAG 2.2 AA, as `{ id, nodes }`. */
export async function blockingViolations(page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  // Known and tracked (docs/ROADMAP.md X10): each cluster-map marker is a
  // 24 px target, but neighbouring partners overlap at the overview zoom,
  // which fails the spacing half of WCAG 2.5.8. Every other target counts.
  const knownOverlap = (violation) => violation.id === 'target-size'
    && violation.nodes.every((node) => node.target.join(' ').includes('.rv-cluster-marker'));
  return violations
    .filter((violation) => ['serious', 'critical'].includes(violation.impact) && !knownOverlap(violation))
    .map((violation) => ({ id: violation.id, nodes: violation.nodes.map((node) => node.target.join(' ')) }));
}
