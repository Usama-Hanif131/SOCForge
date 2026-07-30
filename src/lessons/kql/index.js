import tablesAndPipes from './lessons/01-tables-and-pipes.js';
import whereAndBooleanLogic from './lessons/02-where-and-boolean-logic.js';
import projectFamily from './lessons/03-project-family.js';
import sortTopTake from './lessons/04-sort-top-take.js';
import timeSemantics from './lessons/05-time-semantics.js';
import summarizeCount from './lessons/06-summarize-count.js';
import byGrouping from './lessons/07-by-grouping.js';
import dcountVsCount from './lessons/08-dcount-vs-count.js';
import argMaxMin from './lessons/09-arg-max-min.js';
import makeSetAndPostAggFilter from './lessons/10-make-set-and-post-agg-filter.js';
import stringOperators from './lessons/11-string-operators.js';
import stringParsing from './lessons/12-string-parsing.js';
import dynamicJson from './lessons/13-dynamic-json.js';
import letStatements from './lessons/14-let-statements.js';
import joins from './lessons/15-joins.js';
import union from './lessons/16-union.js';
import capstoneIdentity from './lessons/17-capstone-identity-investigations.js';
import capstoneLateralMovement from './lessons/18-capstone-lateral-movement.js';
import capstonePhishingChain from './lessons/19-capstone-phishing-chain.js';
import capstoneThreatIntelHunt from './lessons/20-capstone-threat-intel-hunt.js';

export default {
  id: 'kql',
  name: 'KQL',
  platform: 'Microsoft Sentinel / Microsoft Defender (Advanced Hunting)',
  description:
    'The query language behind Microsoft Sentinel and Defender XDR — pipe-based, table-first, built for hunting across cloud-scale telemetry. This track goes concept-first, from the pipe model through aggregation, correlation, and the real multi-table investigation patterns MSSP analysts actually use, so you can build large queries yourself instead of memorizing fixed ones.',
  lessons: [
    tablesAndPipes,
    whereAndBooleanLogic,
    projectFamily,
    sortTopTake,
    timeSemantics,
    summarizeCount,
    byGrouping,
    dcountVsCount,
    argMaxMin,
    makeSetAndPostAggFilter,
    stringOperators,
    stringParsing,
    dynamicJson,
    letStatements,
    joins,
    union,
    capstoneIdentity,
    capstoneLateralMovement,
    capstonePhishingChain,
    capstoneThreatIntelHunt,
  ],
};
