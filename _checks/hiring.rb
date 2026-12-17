# Run after the production Jekyll build with ruby _checks/hiring.rb.
require "date"
require "json"
require "yaml"
require "cgi"

def check(condition, message)
  abort message unless condition
end

def read(path)
  File.read(path, encoding: "UTF-8")
end

def postings(html)
  html.scan(%r{<script type="application/ld\+json">(.*?)</script>}m)
      .map { |match| JSON.parse(match.first) }
      .select { |data| data["@type"] == "JobPosting" }
end

home = read("_site/index.html").split("<main>").last.split("</main>").first
careers = read("_site/careers/index.html")
check(postings(home).empty? && postings(careers).empty?, "JobPosting belongs only on a job detail page")
listings = Dir["_site/**/*.html"].reject { |path| path.start_with?("_site/careers/jobs/") }
listing_text = listings.to_h { |path| [path, CGI.unescapeHTML(read(path))] }
jobs = Dir["_job_openings/*.md"]
check(!jobs.empty?, "No job sources found")
jobs.each do |file|
  role = File.basename(file, ".md")
  job = YAML.safe_load(read(file).split(/^---\s*$/, 3)[1])
  url = "/careers/jobs/#{role}/"
  page = read("_site#{url}index.html")
  records = postings(page)
  if !job["active"]
    check(records.empty? && !page.include?('data-hiring-action="apply"'), "#{role} still advertises a closed role")
    next
  end
  check(careers.include?(%Q(href="#{url}")), "#{role} has no Careers link")
  check(home.include?(%Q(href="#{url}")), "#{role} missing on homepage") if job["featured_order"]
  apply = job.fetch("apply_url")
  check(apply.start_with?("https://jobs.dover.com/") && !apply.include?("fcaf9f0d"), "#{role} needs a current Dover form")
  [careers, page].each do |html|
    links = html.scan(/<a\s+[^>]*>/m).select { |tag| tag.include?('data-hiring-action="apply"') && tag.include?(%Q(data-role="#{role}")) }
    check(!links.empty? && links.all? { |tag| tag.include?(%Q(href="#{apply}")) }, "#{role} application mismatch")
  end
  check(records.size == 1, "#{role} needs a confirmed original date, work location and one JobPosting")
  post = records.first
  date = Date.iso8601(job.fetch("date_posted"))
  check(date <= Date.today && post["datePosted"] == date.iso8601, "#{role} date mismatch")
  check(post["title"] == job["title"] && post["url"].end_with?(url), "#{role} title or URL mismatch")
  check(post["jobLocation"].map { |l| l["address"]["addressRegion"] } == job["work_locations"].map { |l| l["region"] }, "#{role} location mismatch")
  (job.fetch("requirements") + job.fetch("responsibilities")).each do |line|
    check(CGI.unescapeHTML(post["description"]).include?(line), "#{role} missing detail: #{line}")
  end
  next unless job["hourly_min"] || job["hourly_max"]
  min, max = job.fetch("hourly_min"), job.fetch("hourly_max")
  salary = post.dig("baseSalary", "value")
  check(min <= max && salary.values_at("minValue", "maxValue", "unitText") == [min, max, "HOUR"], "#{role} salary mismatch")
  range = "$#{min}–$#{max}"
  listing_text.each do |path, html|
    check(!html.match?(/\$\s*#{min}\s*[–—-]\s*\$?\s*#{max}\b/), "#{role} pay range appears on #{path}")
  end
  body = page.split("<main>").last.split("</main>").first
  check([body, post["description"]].all? { |html| html.include?(range) }, "#{role} missing visible or structured pay")
  note = "Hourly rate commensurate with experience."
  track = read("_site/careers/#{job.fetch("track")}/index.html")
  [careers, track, body, post["description"]].each do |html|
    check(html.include?(note), "#{role} missing pay qualifier")
  end
  check(track.include?(%Q(href="#{url}")), "#{role} missing pay details link on track page")
  next unless job["featured_order"]
  card = home.scan(%r{<a\s+[^>]*>.*?</a>}m).find { |a| a.include?(%Q(href="#{url}")) }
  check(card && card.include?(note) && !card.match?(/\$\s*\d/), "#{role} homepage must link to pay without showing amounts")
end
puts "Verified #{jobs.size} job records and their rendered links, dates, salary and job markup."
