Name:           %{package_name}
Version:        %{widgets_version}
Release:        1%{?dist}
Summary:        %{package_description}
License:        MIT
URL:            https://github.com/thinhammer/fixtures
Source0:        %{url}/releases/download/%{version}/%{source_prefix}-%{version}.tar.gz
BuildArch:      noarch
BuildRequires:  jq
Requires:       %{package_requires}
%if %{package_compat}
Provides:       jc372-widgets = %{version}-%{release}
Obsoletes:      jc372-widgets < %{version}-%{release}
Conflicts:      %{other_package}
Obsoletes:      %{other_package}
%else
Conflicts:      fixtures
%endif

%description
%{package_description}.

%prep
%autosetup -n %{source_prefix}-%{version}

%install
bash packaging/install-files.sh "%{buildroot}" %{?package_items}

%files
%license LICENSE
/usr/share/plasma/*/com.github.jc372.*
