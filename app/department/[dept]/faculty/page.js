import React from 'react';
import { Row, Col } from 'react-bootstrap';
import { notFound } from 'next/navigation';
import { findDepartment } from '@/lib/server/departments';
import { monogram } from '@/lib/leadership';
import { getSection } from '@/lib/server/sections';
import { pageMeta } from '@/lib/seo';

export async function generateMetadata({ params }) {
  const { dept } = await params;
  const department = await findDepartment(dept);
  if (!department) return {};
  return pageMeta(`/department/${dept}/faculty`, {
    title: `Faculty — ${department.name}`,
    description: `Faculty members of the ${department.name} department at KMGGP Badalpur, with qualifications and designations.`,
  });
}


export default async function FacultyPage({ params }) {
  const { dept } = await params;
  const department = await findDepartment(dept);
  if (!department) notFound();
  const FACULTY = department.faculty || [];
  const text = await getSection('department-pages');

  // A staff listing has no faculty page — the sidebar never links here, and the
  // URL typed by hand must not render an empty one either.
  if (department.staff) notFound();

  return (
    <>
      <div className="panel">
        <div className="panel-header">
          <i className="bi bi-person-badge" aria-hidden="true" />
          Faculty — {department.name}
        </div>
        <div className="panel-body">
          <p>{text.facultyIntro}</p>

          <Row className="g-4 mt-1">
            {FACULTY.map((member) => (
              <Col lg={4} md={6} key={member.id || member.name}>
                <div className="premium-card h-100 p-4 text-center">
                  {/* A portrait if one has been uploaded, otherwise the initial
                      of the name — the same fallback the leadership grid uses,
                      so a department reads properly before photographs arrive. */}
                  <span
                    className="faculty-photo"
                    role={member.photo ? 'img' : undefined}
                    aria-label={member.photo ? `Photograph of ${member.name}` : undefined}
                    style={{ backgroundImage: member.photo ? `url(${member.photo})` : undefined }}
                  >
                    {member.photo ? '' : monogram(member.name)}
                  </span>
                  <h3 className="h5 fw-bold mb-1">{member.name}</h3>
                  <span className="eyebrow">{member.designation}</span>
                  <div className="gold-rule-thin my-3" />
                  {member.qualification && (
                    <p className="small mb-1">
                      <i className="bi bi-mortarboard-fill text-gold me-2" aria-hidden="true" />
                      {member.qualification}
                    </p>
                  )}
                  {member.experience && (
                    <p className="small mb-0">
                      <i className="bi bi-clock-history text-gold me-2" aria-hidden="true" />
                      {member.experience} of experience
                    </p>
                  )}
                </div>
              </Col>
            ))}
          </Row>
        </div>
      </div>

      <div className="panel mt-4">
        <div className="panel-header">
          <i className="bi bi-table" aria-hidden="true" />
          Faculty Directory
        </div>
        <div className="panel-body p-0">
          <div className="table-wrap">
            <table className="premium-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Name</th>
                  <th scope="col">Designation</th>
                  <th scope="col">Qualification</th>
                  <th scope="col">Experience</th>
                </tr>
              </thead>
              <tbody>
                {FACULTY.map((member, index) => (
                  <tr key={member.id || member.name}>
                    <td>{index + 1}</td>
                    <td>
                      <i className="bi bi-person-circle text-gold me-2" aria-hidden="true" />
                      {member.name}
                    </td>
                    <td>{member.designation}</td>
                    <td>{member.qualification || '—'}</td>
                    <td>{member.experience || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="callout mt-4">
        <i className="bi bi-info-circle-fill" aria-hidden="true" />
        <p>{text.facultyNote}</p>
      </div>
    </>
  );
}
