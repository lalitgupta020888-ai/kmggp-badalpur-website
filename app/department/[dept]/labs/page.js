import React from 'react';
import { Row, Col } from 'react-bootstrap';
import { notFound } from 'next/navigation';
import { findDepartment } from '@/lib/server/departments';
import { getSection } from '@/lib/server/sections';
import { pageMeta } from '@/lib/seo';

export async function generateMetadata({ params }) {
  const { dept } = await params;
  const department = await findDepartment(dept);
  if (!department) return {};
  return pageMeta(`/department/${dept}/labs`, {
    title: `Laboratories — ${department.name}`,
    description: `Laboratories and equipment of the ${department.name} department at KMGGP Badalpur.`,
  });
}

const FEATURES = [
  { icon: 'bi-pc-display', label: 'Modern equipment and workstations' },
  { icon: 'bi-person-workspace', label: 'Individual workbench for every student' },
  { icon: 'bi-shield-check', label: 'Full safety protocols and supervision' },
  { icon: 'bi-clock-fill', label: 'Extended access during project work' },
];

export default async function LabsPage({ params }) {
  const { dept } = await params;
  const department = await findDepartment(dept);
  if (!department) notFound();
  const text = await getSection('department-pages');

  // A staff listing has no laboratories — see the faculty page for the reason.
  if (department.staff) notFound();

  return (
    <>
      <div className="panel">
        <div className="panel-header">
          <i className="bi bi-beaker" aria-hidden="true" />
          Laboratory Facilities — {department.name}
        </div>
        <div className="panel-body">
          <p>{text.labsIntro}</p>

          <Row className="g-4 mt-1">
            {department.labs.map((lab) => (
              <Col md={6} key={lab.name}>
                <div className="premium-card h-100 p-4">
                  <span className="icon-tile mb-3">
                    <i className={`bi ${lab.icon}`} aria-hidden="true" />
                  </span>
                  <h3 className="h5 fw-bold mb-2">{lab.name}</h3>
                  <p className="small mb-0">{lab.text}</p>
                </div>
              </Col>
            ))}
          </Row>
        </div>
      </div>

      <div className="panel mt-4">
        <div className="panel-header">
          <i className="bi bi-stars" aria-hidden="true" />
          What Makes Our Labs Different
        </div>
        <div className="panel-body">
          <Row className="g-3">
            {FEATURES.map((feature) => (
              <Col md={6} key={feature.label}>
                <div className="feature-row align-items-center h-100">
                  <span className="icon-tile icon-tile-sm">
                    <i className={`bi ${feature.icon}`} aria-hidden="true" />
                  </span>
                  <h3 className="h5 mb-0">{feature.label}</h3>
                </div>
              </Col>
            ))}
          </Row>
        </div>
      </div>
    </>
  );
}
