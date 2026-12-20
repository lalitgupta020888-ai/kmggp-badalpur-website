import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import SectionHead from '@/components/SectionHead';
import { getProgrammeTotals } from '@/lib/server/programmes';
import { getSection } from '@/lib/server/sections';
import { paragraphs } from '@/lib/pages';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta('/about');



export default async function AboutPage() {
  const {
    programmes: PROGRAMMES,
    lateralProgrammes: LATERAL_PROGRAMMES,
    programmeCount: PROGRAMME_COUNT,
    totalIntake: TOTAL_INTAKE,
    totalLateral: TOTAL_LATERAL,
    totalSeats: TOTAL_SEATS,
    lateralIntake: LATERAL_INTAKE,
  } = await getProgrammeTotals();

  const page = await getSection('page-about');
  const VALUES = page.values || [];
  const MILESTONES = page.milestones || [];

  return (
    <>
      <PageHeader
        icon="bi-buildings-fill"
        eyebrow="Know the Institute"
        title="About Km. Mayawati Government Girls Polytechnic, Badalpur"
        subtitle="A premier government polytechnic dedicated to empowering women through excellence in technical education."
        crumbs={[{ label: 'About Us' }]}
      />

      <section className="section" style={{ background: 'var(--white)' }}>
        <Container>
          <Row className="g-5 align-items-start">
            <Col lg={7}>
              <SectionHead
                align="start"
                eyebrow={page.eyebrow}
                icon="bi-bookmark-star-fill"
                title={page.title}
              />
              <p className="lead">{page.lead}</p>

              {/* The body is stored as one block with blank lines between
                  paragraphs, so the panel can offer a single text box. */}
              {paragraphs(page.body).map((text) => (
                <p key={text.slice(0, 40)}>{text}</p>
              ))}

              {page.callout && (
                <div className="callout mt-4">
                  <i className="bi bi-quote" aria-hidden="true" />
                  <p>{page.callout}</p>
                </div>
              )}
            </Col>

            <Col lg={5}>
              <div className="panel">
                <div className="panel-header">
                  <i className="bi bi-flag-fill" aria-hidden="true" />
                  Vision &amp; Mission
                </div>
                <div className="panel-body">
                  <h3 className="h5 fw-bold mb-2">
                    <i className="bi bi-eye-fill text-gold me-2" aria-hidden="true" />
                    Vision
                  </h3>
                  <p className="small">
                    To be recognised as a centre of excellence in technical education for women,
                    producing skilled professionals who lead with competence and integrity.
                  </p>

                  <div className="gold-rule-thin my-4" />

                  <h3 className="h5 fw-bold mb-3">
                    <i className="bi bi-bullseye text-gold me-2" aria-hidden="true" />
                    Mission
                  </h3>
                  <ul className="gold-list">
                    <li>Deliver a rigorous academic programme that fosters innovation and lifelong learning.</li>
                    <li>Build industry collaborations for practical exposure and better placements.</li>
                    <li>Provide a safe, inclusive campus where every student can realise her potential.</li>
                    <li>Instil ethical values, discipline and a sense of social responsibility.</li>
                  </ul>
                </div>
              </div>
            </Col>
          </Row>
        </Container>
      </section>

      <section className="section" style={{ background: 'var(--paper)' }}>
        <Container>
          <SectionHead
            eyebrow="What We Stand For"
            icon="bi-gem"
            title="Our Core Values"
          />
          <Row className="g-4">
            {VALUES.map((value) => (
              <Col lg={3} md={6} key={value.title}>
                <div className="premium-card h-100 p-4 text-center">
                  <span className="icon-tile mx-auto mb-4">
                    <i className={`bi ${value.icon}`} aria-hidden="true" />
                  </span>
                  <h3 className="h5 fw-bold mb-3">{value.title}</h3>
                  <p className="small mb-0">{value.text}</p>
                </div>
              </Col>
            ))}
          </Row>
        </Container>
      </section>

      <section className="section" style={{ background: 'var(--white)' }}>
        <Container>
          <Row className="g-5">
            <Col lg={6}>
              <SectionHead
                align="start"
                eyebrow="At a Glance"
                icon="bi-clock-history"
                title="Institute Milestones"
              />
              <ul className="timeline mt-4">
                {MILESTONES.map((item) => (
                  <li key={item.title}>
                    <h4 className="h6">{item.title}</h4>
                    <p>{item.text}</p>
                  </li>
                ))}
              </ul>
            </Col>

            <Col lg={6}>
              {/* No h-100 here — this panel has a sibling below it, and
                  stretching it to the full column height would push the
                  "More About the Institute" panel off the section. */}
              <div className="panel">
                <div className="panel-header">
                  <i className="bi bi-info-circle-fill" aria-hidden="true" />
                  Institute Profile
                </div>
                <div className="panel-body">
                  <div className="contact-line">
                    <span className="icon-tile icon-tile-sm">
                      <i className="bi bi-bank" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="label">Established By</div>
                      <p className="value">Government of Uttar Pradesh, in 2002</p>
                    </div>
                  </div>
                  <div className="contact-line">
                    <span className="icon-tile icon-tile-sm">
                      <i className="bi bi-rulers" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="label">Campus Area</div>
                      <p className="value">7.3 acres</p>
                    </div>
                  </div>
                  <div className="contact-line">
                    <span className="icon-tile icon-tile-sm">
                      <i className="bi bi-award-fill" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="label">Approval</div>
                      <p className="value">
                        All India Council for Technical Education (AICTE), New Delhi
                      </p>
                    </div>
                  </div>
                  <div className="contact-line">
                    <span className="icon-tile icon-tile-sm">
                      <i className="bi bi-patch-check-fill" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="label">Affiliation</div>
                      <p className="value">Board of Technical Education, Uttar Pradesh (BTEUP)</p>
                    </div>
                  </div>
                  <div className="contact-line">
                    <span className="icon-tile icon-tile-sm">
                      <i className="bi bi-diagram-3-fill" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="label">Programmes</div>
                      <p className="value">
                        {PROGRAMME_COUNT} programmes · {TOTAL_INTAKE} sanctioned seats ·{' '}
                        {TOTAL_LATERAL} lateral entry seats
                      </p>
                    </div>
                  </div>
                  <div className="contact-line">
                    <span className="icon-tile icon-tile-sm">
                      <i className="bi bi-geo-alt-fill" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="label">Location</div>
                      <p className="value">Badalpur, Gautam Buddha Nagar, Uttar Pradesh</p>
                    </div>
                  </div>

                  <div className="d-flex flex-wrap gap-3 mt-4">
                    <Link href="/admission/courses" className="btn-gold">
                      <i className="bi bi-collection-fill" aria-hidden="true" />
                      Courses Offered
                    </Link>
                    <Link href="/contact" className="btn-outline-navy">
                      <i className="bi bi-envelope-fill" aria-hidden="true" />
                      Contact Us
                    </Link>
                  </div>
                </div>
              </div>

              <div className="panel mt-4">
                <div className="panel-header">
                  <i className="bi bi-folder2-open" aria-hidden="true" />
                  More About the Institute
                </div>
                <div className="panel-body">
                  <Link href="/about/vision-mission" className="doc-link">
                    <i className="bi bi-bullseye" aria-hidden="true" />
                    Vision &amp; Mission
                    <i className="bi bi-arrow-right-short" aria-hidden="true" />
                  </Link>
                  <Link href="/about/principal-message" className="doc-link">
                    <i className="bi bi-person-video2" aria-hidden="true" />
                    Principal&apos;s Message
                    <i className="bi bi-arrow-right-short" aria-hidden="true" />
                  </Link>
                  <Link href="/about/approvals" className="doc-link">
                    <i className="bi bi-patch-check-fill" aria-hidden="true" />
                    Approvals by Statutory Bodies
                    <i className="bi bi-arrow-right-short" aria-hidden="true" />
                  </Link>
                  <Link href="/about/aicte-approvals" className="doc-link mb-0">
                    <i className="bi bi-file-earmark-pdf-fill" aria-hidden="true" />
                    AICTE Approval Letters
                    <i className="bi bi-arrow-right-short" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Col>
          </Row>
        </Container>
      </section>
    </>
  );
}
