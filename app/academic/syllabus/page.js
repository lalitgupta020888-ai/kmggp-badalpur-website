import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import SectionHead from '@/components/SectionHead';
import { getSection } from '@/lib/server/sections';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta('/academic/syllabus');


/** `href` unset means there is nothing to point at yet — see the render. */
const REFERENCES = [
  { icon: 'bi-globe2', label: 'BTEUP Official Website', href: 'https://bteup.ac.in/' },
  { icon: 'bi-file-earmark-ruled-fill', label: 'Examination Scheme' },
  { icon: 'bi-journals', label: 'Recommended Reading List' },
];

const SEMESTERS = [
  'First & Second Semester (Common Curriculum)',
  'Third Semester — Branch Specialisation Begins',
  'Fourth Semester — Core Subjects & Laboratories',
  'Fifth Semester — Advanced Electives',
  'Sixth Semester — Major Project & Industrial Training',
];

export default async function Syllabus() {
  const BRANCHES = await getSection('syllabus');

  return (
    <>
      <PageHeader
        icon="bi-journal-bookmark"
        eyebrow="Academics"
        title="Syllabus"
        subtitle="Branch-wise diploma syllabus as prescribed by the Board of Technical Education, Uttar Pradesh."
        crumbs={[{ label: 'Academics' }, { label: 'Syllabus' }]}
      />

      <section className="section" style={{ background: 'var(--white)' }}>
        <Container>
          <SectionHead
            eyebrow="Download Centre"
            icon="bi-download"
            title="Curriculum by Programme"
            subtitle="Select your programme to download its complete curriculum."
          />

          <Row className="g-4">
            {BRANCHES.map((branch) => (
              <Col xl={3} md={6} key={branch.name}>
                <div className="premium-card h-100 p-4 d-flex flex-column">
                  <span className="icon-tile mb-4">
                    <i className={`bi ${branch.icon}`} aria-hidden="true" />
                  </span>
                  <h3 className="h5 fw-bold mb-3">{branch.name}</h3>
                  <p className="small flex-grow-1">{branch.text}</p>
                  <div className="gold-rule-thin my-3" />
                  <Link href={`/academic/syllabus/${branch.slug}`} className="doc-link mb-0">
                    <i className="bi bi-file-earmark-pdf-fill" aria-hidden="true" />
                    <span className="flex-grow-1">Download Syllabus (PDF)</span>
                    <i className="bi bi-arrow-right-short" aria-hidden="true" />
                  </Link>
                </div>
              </Col>
            ))}
          </Row>

          <Row className="g-4 mt-2">
            <Col lg={7}>
              <div className="panel h-100">
                <div className="panel-header">
                  <i className="bi bi-list-ol" aria-hidden="true" />
                  Semester-wise Structure
                </div>
                <div className="panel-body">
                  <ul className="gold-list is-numbered">
                    {SEMESTERS.map((semester) => (
                      <li key={semester}>{semester}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Col>

            <Col lg={5}>
              <div className="panel h-100">
                <div className="panel-header">
                  <i className="bi bi-link-45deg" aria-hidden="true" />
                  Reference Links
                </div>
                <div className="panel-body">
                  {REFERENCES.map((item, index) => {
                    const last = index === REFERENCES.length - 1 ? ' mb-0' : '';

                    return item.href ? (
                      <a
                        href={item.href}
                        className={`doc-link${last}`}
                        key={item.label}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <i className={`bi ${item.icon}`} aria-hidden="true" />
                        <span className="flex-grow-1">{item.label}</span>
                        <i className="bi bi-box-arrow-up-right doc-link-external" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className={`doc-link is-pending${last}`} key={item.label}>
                        <i className={`bi ${item.icon}`} aria-hidden="true" />
                        <span className="flex-grow-1">{item.label}</span>
                        <span className="doc-link-soon">Awaited</span>
                      </span>
                    );
                  })}

                  <div className="callout mt-4">
                    <i className="bi bi-info-circle-fill" aria-hidden="true" />
                    <p>
                      Syllabus documents are updated whenever BTEUP revises the curriculum. Always
                      verify the session year printed on the document before use.
                    </p>
                  </div>
                </div>
              </div>
            </Col>
          </Row>
        </Container>
      </section>
    </>
  );
}
