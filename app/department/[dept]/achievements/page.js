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
  return pageMeta(`/department/${dept}/achievements`, {
    title: `Achievements — ${department.name}`,
    description: `Achievements of students and faculty of the ${department.name} department at KMGGP Badalpur.`,
  });
}



export default async function AchievementsPage({ params }) {
  const { dept } = await params;
  const department = await findDepartment(dept);
  if (!department) notFound();
  const text = await getSection('department-pages');
  const ACHIEVEMENTS = department.achievements || [];
  const AWARDS = department.awards || [];

  // A staff listing has no achievements page — see the faculty page for the reason.
  if (department.staff) notFound();

  return (
    <>
      <div className="panel">
        <div className="panel-header">
          <i className="bi bi-trophy" aria-hidden="true" />
          Achievements — {department.name}
        </div>
        <div className="panel-body">
          <p>{text.achievementsIntro}</p>

          <Row className="g-4 mt-1">
            {ACHIEVEMENTS.map((item) => (
              <Col md={6} key={item.title}>
                <div className="premium-card h-100 p-4">
                  <span className="icon-tile mb-3">
                    <i className={`bi ${item.icon}`} aria-hidden="true" />
                  </span>
                  <h3 className="h5 fw-bold mb-2">{item.title}</h3>
                  <p className="small mb-0">{item.text}</p>
                </div>
              </Col>
            ))}
          </Row>
        </div>
      </div>

      <div className="panel mt-4">
        <div className="panel-header">
          <i className="bi bi-award-fill" aria-hidden="true" />
          Recent Awards &amp; Recognition
        </div>
        <div className="panel-body p-0">
          <div className="table-wrap">
            <table className="premium-table">
              <thead>
                <tr>
                  <th scope="col">Year</th>
                  <th scope="col">Award / Recognition</th>
                </tr>
              </thead>
              <tbody>
                {AWARDS.map((award) => (
                  <tr key={award.title}>
                    <td>{award.year}</td>
                    <td>
                      <i className={`bi ${award.icon} text-gold me-2`} aria-hidden="true" />
                      {award.title}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
