import type { Database, Row } from '#source/adapters/database/database';
import type { ReviewRepository, StoredReview } from '#source/application/ports';
import {
  enumMember,
  GROUP_OPPORTUNITIES,
  groupedByOpportunity,
  parseTextArray,
  textColumn,
} from '#source/adapters/database/rows';
import { allReviewSubjects, Profession } from '#source/domain/review';

export function reviewRepository(database: Database): ReviewRepository {
  return {
    add: async (opportunityId, stored) => {
      const { review } = stored;
      await database
        .prepare(
          'INSERT INTO professional_reviews (id, opportunity_id, profession, professional_name, registration_number, reviewed_on, scope, subjects, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          stored.id,
          opportunityId,
          review.profession,
          review.professionalName,
          review.registrationNumber,
          review.reviewedOn,
          review.scope,
          JSON.stringify(review.subjects),
          stored.createdAt,
          stored.createdBy,
          stored.createdAt,
          stored.createdBy,
        )
        .run();
    },
    forGroup: async (groupId) => {
      const { results } = await database
        .prepare(
          `SELECT professional_reviews.*, people.display_name FROM professional_reviews JOIN people ON people.id = professional_reviews.created_by WHERE opportunity_id IN (${GROUP_OPPORTUNITIES}) ORDER BY professional_reviews.created_at, professional_reviews.id`,
        )
        .bind(groupId)
        .all();
      return groupedByOpportunity(results, (row) => reviewFrom(row));
    },
    forOpportunity: async (opportunityId) => {
      const { results } = await database
        .prepare(
          'SELECT professional_reviews.*, people.display_name FROM professional_reviews JOIN people ON people.id = professional_reviews.created_by WHERE opportunity_id = ? ORDER BY professional_reviews.created_at, professional_reviews.id',
        )
        .bind(opportunityId)
        .all();
      return results.map((row) => reviewFrom(row));
    },
  };
}

function reviewFrom(row: Row): StoredReview {
  return {
    authorName: textColumn(row, 'display_name'),
    createdAt: textColumn(row, 'created_at'),
    createdBy: textColumn(row, 'created_by'),
    id: textColumn(row, 'id'),
    review: {
      profession: enumMember(Object.values(Profession), textColumn(row, 'profession')),
      professionalName: textColumn(row, 'professional_name'),
      registrationNumber: textColumn(row, 'registration_number'),
      reviewedOn: textColumn(row, 'reviewed_on'),
      scope: textColumn(row, 'scope'),
      subjects: parseTextArray(textColumn(row, 'subjects')).map((subject) =>
        enumMember(allReviewSubjects(), subject),
      ),
    },
  };
}
