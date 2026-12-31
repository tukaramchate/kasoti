-- Baseline schema, generated from the JPA entities with Hibernate's PostgreSQL dialect.
-- Existing databases (built by ddl-auto=update) are baselined at version 1 and skip this file.
-- Every later schema change needs a new file: V2__short_description.sql, V3__...

create sequence answer_id_seq start with 1 increment by 1;
create sequence proctor_session_id_seq start with 1 increment by 1;
create sequence proctor_violation_id_seq start with 1 increment by 1;
create sequence question_id_seq start with 1 increment by 1;
create sequence quiz_attempt_id_seq start with 1 increment by 1;
create sequence quiz_id_seq start with 1 increment by 1;
create sequence user_id_seq start with 1 increment by 1;
create table answer (is_correct boolean, marks_obtained integer, time_spent_seconds integer, attempt_id bigint not null, id bigint not null, question_id bigint not null, evaluation_status varchar(20) check (evaluation_status in ('AUTO_GRADED','PENDING','EVALUATED')), evaluation_comment TEXT, selected_option varchar(255), text_answer TEXT, primary key (id));
create table answer_selected_option (answer_id bigint not null, selected_option varchar(255));
create table login_attempt (failed_attempts integer not null, last_failed_at timestamp(6) not null, attempt_key varchar(64) not null, username varchar(100) not null, primary key (attempt_key));
create table password_reset_token (expires_at timestamp(6) not null, id bigserial not null, user_id bigint not null, token_hash varchar(64) not null unique, primary key (id));
create table proctor_session (warning_count integer not null, warning_limit integer not null, created_at timestamp(6), id bigint not null, quiz_id bigint not null, user_id bigint not null, status varchar(20) not null check (status in ('ACTIVE','TERMINATED','COMPLETED')), reference_image_path varchar(255), primary key (id), constraint uq_proctor_user_quiz unique (user_id, quiz_id));
create table proctor_violation (id bigint not null, occurred_at timestamp(6), session_id bigint not null, severity varchar(10) not null, violation_type varchar(30) not null check (violation_type in ('NO_FACE','MULTIPLE_PERSON','PHONE_DETECTED','FACE_MISMATCH','TAB_SWITCH','FULLSCREEN_EXIT','SYSTEM_ERROR')), frame_image_path varchar(255), primary key (id));
create table question (marks integer not null check (marks>=1), id bigint not null, quiz_id bigint, question_type varchar(20) check (question_type in ('MCQ','MSQ','TRUE_FALSE','DESCRIPTIVE')), keywords varchar(1000), correct_option varchar(255), model_answer TEXT, text TEXT not null, primary key (id));
create table question_correct_option (question_id bigint not null, correct_option varchar(255));
create table question_option (question_id bigint not null, options varchar(255));
create table quiz (full_screen_required boolean, negative_marking boolean, pass_percentage integer check ((pass_percentage>=0) and (pass_percentage<=100)), shuffle_options boolean, shuffle_questions boolean, time_limit_minutes integer check (time_limit_minutes>=1), created_at timestamp(6), created_by bigint not null, end_time timestamp(6), id bigint not null, start_time timestamp(6), updated_at timestamp(6), difficulty varchar(10), tags varchar(500), category varchar(255), description TEXT, share_code varchar(255) unique, status varchar(255) not null check (status in ('DRAFT','PUBLISHED','CLOSED')), title varchar(255) not null, primary key (id));
create table quiz_attempt (correct_answers integer, marks_obtained integer, score integer not null, time_taken_seconds integer, total_marks integer, total_questions integer not null, attempted_at timestamp(6), id bigint not null, quiz_id bigint not null, user_id bigint not null, primary key (id), constraint uq_user_quiz unique (user_id, quiz_id));
create table "user" (token_version integer, created_at timestamp(6), id bigint not null, updated_at timestamp(6), username varchar(50) not null unique, name varchar(100), email varchar(255) not null unique, password varchar(255) not null, phone varchar(255), role varchar(255) not null check (role in ('ADMIN','TEACHER','STUDENT')), primary key (id));
create index idx_login_attempt_username on login_attempt (username);
create index idx_reset_token_user on password_reset_token (user_id);
alter table if exists answer add constraint FKnjislobu68b0lv9jv3q6a93me foreign key (attempt_id) references quiz_attempt;
alter table if exists answer add constraint FK8frr4bcabmmeyyu60qt7iiblo foreign key (question_id) references question;
alter table if exists answer_selected_option add constraint FKjx9dnrnt9c3lewfx5nsd42ilm foreign key (answer_id) references answer;
alter table if exists proctor_session add constraint FKcy20uin1kn14f8envs9xpfdbi foreign key (quiz_id) references quiz;
alter table if exists proctor_session add constraint FKna0mowin5na2lrhiqpwbukm0i foreign key (user_id) references "user";
alter table if exists proctor_violation add constraint FK88on2wlo225iwj2md76acjgsq foreign key (session_id) references proctor_session;
alter table if exists question add constraint FKb0yh0c1qaxfwlcnwo9dms2txf foreign key (quiz_id) references quiz;
alter table if exists question_correct_option add constraint FKt4kiigkpbalr5uy4bek1ch5md foreign key (question_id) references question;
alter table if exists question_option add constraint FKmmdv54rmm5hkgxbn1008ix87n foreign key (question_id) references question;
alter table if exists quiz add constraint FKg1l2ilpg9258i7uwqyduy078m foreign key (created_by) references "user";
alter table if exists quiz_attempt add constraint FK8l6wmgul0rgeha0lp6abrp5fa foreign key (quiz_id) references quiz;
alter table if exists quiz_attempt add constraint FKjki6gy5oaar8t693clr7cndk5 foreign key (user_id) references "user";
