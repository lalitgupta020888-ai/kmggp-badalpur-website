import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import SectionHead from '@/components/SectionHead';
import { getProgrammeTotals } from '@/lib/server/programmes';
import { getSection } from '@/lib/server/sections';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta('/about/aicte-approvals');


export default async function AicteApprovalsPage() {
  const {
    programmes: PROGRAMMES,
    lateralProgrammes: LATERAL_PROGRAMMES,
    programmeCount: PROGRAMME_COUNT,
    totalIntake: TOTAL_INTAKE,
    totalLateral: TOTAL_LATERAL,
    totalSeats: TOTAL_SEATS,
    lateralIntake: LATERAL_INTAKE,
  } = await getProgrammeTotals();

  const LETTERS = await getSection('aicte-letters');

  return (
    <>
      <PageHeader
        icon="bi-file-earmark-pdf-fill"
        eyebrow="About the Institute"
        title="AICTE Approval Letters"
        subtitle="Year-wise Extension of Approval letters issued by the All India Council for Technical Education."
        crumbs={[{ label: 'About', href: '/about' }, { label: 'AICTE Approval Letters' }]}
      />

      <section className="section" style={{ background: 'var(--white)' }}>
        <Container>
          <SectionHead
            eyebrow="Download Centre"
            icon="bi-download"
            title="Extension of Approval — Session-wise"
            subtitle="AICTE issues an Extension of Approval (EOA) letter for each academic session, confirming the approved programmes and sanctioned intake."
          />

          <Row className="g-4">
            <Col lg={7}>
              <div className="panel h-100">
                <div className="panel-header">
                  <i className="bi bi-folder2-open" aria-hidden="true" />
                  Approval Letters
                </div>
                <div className="panel-body">
                  {/* A letter is a real download once its PDF has been uploaded.
                      Until then the row still lists the session, but as text —
                      it used to link to "#", which looked live and went nowhere. */}
                  {LETTERS.map((letter) => {
                    const body = (
                      <>
                        <i className="bi bi-file-earmark-pdf-fill" aria-hidden="true" />
                        <span>
                          EOA {letter.session}
                          <span
                            className="d-block small fw-normal"
                            style={{ color: 'var(--ink-faint)' }}
                          >
                            {letter.type}
                            {!letter.file && ' — not yet published'}
                          </span>
                        </span>
                        {letter.file && <i className="bi bi-arrow-right-short" aria-hidden="true" />}
                      </>
                    );

                    return letter.file ? (
                      <a
                        href={letter.file}
                        className="doc-link"
                        key={letter.id || letter.session}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {body}
                      </a>
                    ) : (
                      <span className="doc-link" key={letter.id || letter.session}>
                        {body}
                      </span>
                    );
                  })}

                  <div className="callout mt-4">
                    <i className="bi bi-info-circle-fill" aria-hidden="true" />
                    <p>
                      PDF copies will be uploaded here as each letter is received from AICTE. The
                      current session&apos;s letter can also be verified directly on the AICTE web
                      portal.
                    </p>
                  </div>
                </div>
              </div>
            </Col>

            <Col lg={5}>
              <div className="panel">
                <div className="panel-header">
                  <i className="bi bi-info-circle-fill" aria-hidden="true" />
                  Institute Details
                </div>
                <div className="panel-body">
                  <div className="contact-line">
                    <span className="icon-tile icon-tile-sm">
                      <i className="bi bi-bank" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="label">Institute Name</div>
                      <p className="value">Km. Mayawati Government Girls Polytechnic, Badalpur</p>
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
                  <div className="contact-line">
                    <span className="icon-tile icon-tile-sm">
                      <i className="bi bi-diagram-3-fill" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="label">Institute Type</div>
                      <p className="value">Government · Women only</p>
                    </div>
                  </div>
                  <div className="contact-line">
                    <span className="icon-tile icon-tile-sm">
                      <i className="bi bi-people-fill" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="label">Total Sanctioned Intake</div>
                      <p className="value">
                        {TOTAL_SEATS} seats across {PROGRAMME_COUNT} programmes (with Lateral Entry)
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="side-cta mt-4">
                <i className="bi bi-patch-check-fill side-cta-icon" aria-hidden="true" />
                <h4 className="h6">Other Statutory Approvals</h4>
                <p>See the full list of bodies that approve, affiliate and regulate the institute.</p>
                <Link href="/about/approvals" className="btn-gold btn-sm">
                  View Approvals
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
              </div>
            </Col>
          </Row>

          <div className="panel mt-4">
            <div className="panel-header">
              <i className="bi bi-table" aria-hidden="true" />
              Approved Programmes &amp; Sanctioned Intake
            </div>
            <div className="panel-body p-0">
              <div className="table-wrap">
                <table className="premium-table">
                  <thead>
                    <tr>
                      <th scope="col">Programme</th>
                      <th scope="col">Level</th>
                      <th scope="col">Duration</th>
                      <th scope="col">Approved Intake</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PROGRAMMES.map((programme) => (
                      <tr key={programme.name}>
                        <td>
                          <i className={`bi ${programme.icon} text-gold me-2`} aria-hidden="true" />
                          {programme.name}
                        </td>
                        <td>{programme.level}</td>
                        <td>{programme.years}</td>
                        <td>
                          {programme.intake}
                          {programme.lateral ? ` + ${programme.lateral} lateral` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="table-total">
                      <td>
                        <i className="bi bi-people-fill text-gold me-2" aria-hidden="true" />
                        Total Approved Intake
                      </td>
                      <td>—</td>
                      <td>—</td>
                      <td>
                        {TOTAL_SEATS}
                        <span className="table-total-note">
                          {TOTAL_INTAKE} sanctioned + {TOTAL_LATERAL} lateral
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
